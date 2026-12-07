import json
import sys

body, status = sys.stdin.read().rstrip().rsplit('\n', 1)
results = json.loads(body)['results']
print(status)
print(f'Найдено: {len(results)}')
for item in results:
    print(f'{item["repo"]}/{item["path"]}/{item["name"]}')
