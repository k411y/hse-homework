# ДЗ 1 по инструментам промышленной разработки

[Отчёт по заданиям 1–15](ИПР_ДЗ1_ЧанышевТимур_терминал.docx) содержит команды, ответы Artifactory и скриншоты интерфейса и терминала. В каталоге [`artifactory-lab`](artifactory-lab) находятся конфигурация стенда, исходники приложения обеих версий, скрипты работы с артефактами и AQL-запросы.

Скрипты `health_summary.py` и `aql_files.py` выводят сокращённые ответы API в том виде, в котором они показаны на скриншотах.

## Стенд и репозиторий

Команды выполняются в Bash из каталога `artifactory-lab`. Для запуска нужны Docker Compose, Python 3, `curl`, `tar` и `sha256sum`.

```bash
docker compose up -d
docker compose ps
curl -fsS http://localhost:8082/router/api/v1/system/health
```

В веб-интерфейсе `http://localhost:8082` войдите под `admin` с первоначальным паролем `password`, задайте новый пароль и создайте локальный репозиторий `myapp-local` формата Generic. Затем введите новый пароль в Bash.

```bash
read -rsp 'Пароль Artifactory: ' ARTIFACTORY_PASSWORD
printf '\n'
export ARTIFACTORY_PASSWORD
BASE=http://localhost:8081/artifactory
curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" "$BASE/api/repositories"
```

## Сборка и проверка артефактов

```bash
mkdir -p build/download
python myapp/1.0.0/main.py
tar -czf build/myapp-1.0.0.tar.gz -C myapp/1.0.0 .
tar -tzf build/myapp-1.0.0.tar.gz
bash upload.sh 1.0.0

FILE=myapp-1.0.0.tar.gz
ITEM="myapp-local/myapp/1.0.0/$FILE"
curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" -o "build/download/$FILE" "$BASE/$ITEM"
sha256sum "build/download/$FILE"
curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" "$BASE/api/storage/$ITEM"
bash info.sh

tar -czf build/myapp-1.0.1.tar.gz -C myapp/1.0.1 .
bash upload.sh 1.0.1
bash checked-upload.sh
bash checked-upload.sh 0000
```

На странице **Artifacts** можно открыть карточку файла 1.0.0 и посмотреть его SHA-256, а затем проверить дерево с обеими версиями. Проверка при загрузке возвращает `201` для верной суммы и `409` для `0000`.

## Поиск AQL

```bash
curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" -H 'Content-Type: text/plain' \
  --data-binary @aql/all.aql "$BASE/api/search/aql"
curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" -H 'Content-Type: text/plain' \
  --data-binary @aql/version-1.0.0.aql "$BASE/api/search/aql"
```

Первый запрос находит три опубликованных архива, включая загрузку с проверенной суммой. Второй возвращает один архив версии 1.0.0.
