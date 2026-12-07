# ДЗ 1 — Artifactory

[Отчёт по заданиям 1–15](ИПР_ДЗ1_ЧанышевТимур.docx)

В `artifactory-lab` лежат настройки стенда, исходники `myapp` версий 1.0.0 и 1.0.1, скрипты и AQL-запросы.

Стенд запускается из `artifactory-lab` командой `docker compose up -d`. В интерфейсе на `http://localhost:8082` нужно сменить пароль `admin` и создать локальный репозиторий `myapp-local` типа Generic.

```bash
read -rsp 'Пароль admin: ' ARTIFACTORY_PASSWORD
printf '\n'
export ARTIFACTORY_PASSWORD

mkdir -p build
tar -czf build/myapp-1.0.0.tar.gz -C myapp/1.0.0 .
tar -czf build/myapp-1.0.1.tar.gz -C myapp/1.0.1 .
bash upload.sh 1.0.0
bash upload.sh 1.0.1
```
