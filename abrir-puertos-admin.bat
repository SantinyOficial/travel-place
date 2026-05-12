@echo off
echo Abriendo puertos para TravelPlace...

REM Eliminar reglas anteriores si existen
netsh advfirewall firewall delete rule name="TravelPlace Backend 3001" >nul 2>&1
netsh advfirewall firewall delete rule name="TravelPlace Frontend 4200" >nul 2>&1

REM Crear reglas nuevas para TODOS los perfiles (Domain, Private, Public)
netsh advfirewall firewall add rule name="TravelPlace Backend 3001" dir=in action=allow protocol=TCP localport=3001 profile=any
netsh advfirewall firewall add rule name="TravelPlace Frontend 4200" dir=in action=allow protocol=TCP localport=4200 profile=any

REM Cambiar perfil de red Ethernet a Private para permitir acceso local
powershell -Command "Get-NetConnectionProfile | Set-NetConnectionProfile -NetworkCategory Private"

echo.
echo Listo. Puertos 3001 y 4200 abiertos en todos los perfiles de red.
echo La red local ahora esta configurada como Privada.
pause
