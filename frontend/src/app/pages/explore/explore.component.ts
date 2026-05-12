import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { NavbarComponent } from '../../components/navbar/navbar.component';

interface CommentItem {
  id: number;
  content: string;
  username: string;
  avatar_url?: string;
  created_at: string;
  user_id: number;
}

interface ExplorePost {
  id: number;
  user: {
    id: number;
    name: string;
    username: string;
    initial: string;
    avatarColor: string;
  };
  place: {
    name: string;
    description: string;
    imageUrl: string;
    rating: number;
    location: string;
    tags: string[];
  };
  likes: number;
  comments: number;
  timeAgo: string;
  liked: boolean;
  badgeId?: number;
  showComments: boolean;
  commentsData: CommentItem[];
  commentsLoading: boolean;
  newComment: string;
  postingComment: boolean;
}

@Component({
  selector: 'app-explore',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './explore.component.html',
  styleUrl: './explore.component.css'
})
export class ExploreComponent implements OnInit {
  posts: ExplorePost[] = [];
  loading = true;
  error = '';
  currentUser: User | null = null;
  copiedPostId: number | null = null;
  stories: { name: string; initial: string; color: string }[] = [];
  skeletons = [1, 2, 3];

  readonly avatarColors = [
    '#E91E8C', '#1565C0', '#6A1B9A', '#E65100',
    '#00838F', '#2E7D32', '#C62828', '#F57F17',
    '#4527A0', '#00695C'
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadExplore();
  }

  private loadExplore(): void {
    this.loading = true;
    this.error = '';

    const placesPromise = this.apiService.getAllPlaces();
    const badgesPromise = this.currentUser
      ? this.apiService.getUserBadges(this.currentUser.id)
      : Promise.resolve({ data: { badges: [] } });

    Promise.all([placesPromise, badgesPromise])
      .then(([placesRes, badgesRes]) => {
        const places: any[] = placesRes.data.places || [];
        const badges: any[] = badgesRes.data.badges || [];

        const likedMap = new Map<number, number>();
        badges
          .filter((b: any) => b.badge_type === 'like')
          .forEach((b: any) => likedMap.set(Number(b.place_id), Number(b.id)));

        this.posts = places.map(p => this.mapPlaceToPost(p, likedMap));
        this.buildStories(places);
        this.loading = false;
      })
      .catch(() => {
        this.error = 'No se pudieron cargar los lugares. Verifica tu conexión e intenta de nuevo.';
        this.loading = false;
      });
  }

  private mapPlaceToPost(place: any, likedMap: Map<number, number>): ExplorePost {
    const imgSrc = place.image_url || place.photo_url
      || `https://picsum.photos/seed/place${place.id}/700/450`;
    const initial = place.name.charAt(0).toUpperCase();
    const userId = Number(place.user_id);
    const color = this.avatarColors[userId % this.avatarColors.length];
    const liked = likedMap.has(place.id);

    return {
      id: place.id,
      user: {
        id: userId,
        name: place.username || `Viajero ${userId}`,
        username: place.username || `viajero_${userId}`,
        initial,
        avatarColor: color
      },
      place: {
        name: place.name,
        description: place.description,
        imageUrl: imgSrc,
        rating: Number(place.rating),
        location: `${Number(place.latitude).toFixed(2)}°, ${Number(place.longitude).toFixed(2)}°`,
        tags: []
      },
      likes: liked ? 1 : 0,
      comments: 0,
      timeAgo: this.timeAgo(place.created_at),
      liked,
      badgeId: liked ? likedMap.get(place.id) : undefined,
      showComments: false,
      commentsData: [],
      commentsLoading: false,
      newComment: '',
      postingComment: false
    };
  }

  private buildStories(places: any[]): void {
    const seenUsers = new Set<number>();
    const result: { name: string; initial: string; color: string }[] = [];

    if (this.currentUser) {
      seenUsers.add(this.currentUser.id);
      result.push({
        name: this.currentUser.username,
        initial: this.currentUser.username.charAt(0).toUpperCase(),
        color: this.avatarColors[this.currentUser.id % this.avatarColors.length]
      });
    }

    places.forEach(p => {
      const uid = Number(p.user_id);
      if (!seenUsers.has(uid)) {
        seenUsers.add(uid);
        const name = p.username ? p.username : `Viajero ${uid}`;
        result.push({
          name: name.length > 9 ? name.substring(0, 9) : name,
          initial: name.charAt(0).toUpperCase(),
          color: this.avatarColors[uid % this.avatarColors.length]
        });
      }
    });

    this.stories = result;
  }

  private timeAgo(dateStr: string | Date): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffH = Math.floor(diffMin / 60);
    const diffD = Math.floor(diffH / 24);
    const diffW = Math.floor(diffD / 7);
    const diffMo = Math.floor(diffD / 30);

    if (diffMin < 1) return 'ahora mismo';
    if (diffMin < 60) return `hace ${diffMin} min`;
    if (diffH < 24) return `hace ${diffH} h`;
    if (diffD === 1) return 'hace 1 día';
    if (diffD < 7) return `hace ${diffD} días`;
    if (diffW === 1) return 'hace 1 semana';
    if (diffW < 4) return `hace ${diffW} semanas`;
    if (diffMo === 1) return 'hace 1 mes';
    return `hace ${diffMo} meses`;
  }

  getStars(rating: number): string[] {
    return Array(5).fill('').map((_, i) => i < Math.round(rating) ? 'full' : 'empty');
  }

  formatLikes(n: number): string {
    if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
    return n.toString();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = `https://picsum.photos/seed/fallback/700/450`;
  }

  toggleLike(post: ExplorePost): void {
    if (!this.currentUser) { this.router.navigate(['/login']); return; }
    const wasLiked = post.liked;
    post.liked = !wasLiked;
    post.likes += post.liked ? 1 : -1;

    if (!wasLiked) {
      this.apiService.createBadge(post.id, 'like')
        .then((res: any) => { post.badgeId = res.data.badge?.id; })
        .catch(() => { post.liked = wasLiked; post.likes -= 1; });
    } else if (post.badgeId) {
      this.apiService.deleteBadge(post.badgeId)
        .then(() => { post.badgeId = undefined; })
        .catch(() => { post.liked = wasLiked; post.likes += 1; });
    }
  }

  toggleComments(post: ExplorePost): void {
    post.showComments = !post.showComments;
    if (post.showComments && post.commentsData.length === 0 && !post.commentsLoading) {
      this.loadComments(post);
    }
  }

  private loadComments(post: ExplorePost): void {
    post.commentsLoading = true;
    this.apiService.getPlaceComments(post.id)
      .then((res: any) => {
        post.commentsData = res.data.comments || [];
        post.comments = post.commentsData.length;
        post.commentsLoading = false;
      })
      .catch(() => { post.commentsLoading = false; });
  }

  submitComment(post: ExplorePost): void {
    const content = post.newComment.trim();
    if (!content || post.postingComment) return;
    if (!this.currentUser) { this.router.navigate(['/login']); return; }

    post.postingComment = true;
    this.apiService.createComment(post.id, content)
      .then((res: any) => {
        const newComment: CommentItem = {
          id: res.data.comment.id,
          content: res.data.comment.content,
          username: this.currentUser!.username,
          avatar_url: this.currentUser!.avatar_url,
          created_at: res.data.comment.created_at,
          user_id: this.currentUser!.id
        };
        post.commentsData = [newComment, ...post.commentsData];
        post.comments += 1;
        post.newComment = '';
        post.postingComment = false;
      })
      .catch(() => { post.postingComment = false; });
  }

  deleteComment(post: ExplorePost, commentId: number): void {
    this.apiService.deleteComment(commentId).then(() => {
      post.commentsData = post.commentsData.filter(c => c.id !== commentId);
      post.comments = Math.max(0, post.comments - 1);
    });
  }

  commentTimeAgo(dateStr: string): string {
    return this.timeAgo(dateStr);
  }

  isMyComment(comment: CommentItem): boolean {
    return !!this.currentUser && this.currentUser.id === comment.user_id;
  }

  sharePlace(post: ExplorePost): void {
    const text = `${post.place.name} — ${post.place.description.substring(0, 100)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.copiedPostId = post.id;
        setTimeout(() => { this.copiedPostId = null; }, 2000);
      });
    }
  }

  retry(): void {
    this.loadExplore();
  }

  sortByRating = (a: ExplorePost, b: ExplorePost): number =>
    b.place.rating - a.place.rating;

  goToMap(): void { this.router.navigate(['/map']); }
  goToProfile(): void { this.router.navigate(['/profile']); }
  goToLogin(): void { this.router.navigate(['/login']); }
  logout(): void { this.authService.logout(); this.router.navigate(['/login']); }
}
