import json
import sys

body, status = sys.stdin.read().rstrip().rsplit('\n', 1)
health = json.loads(body)
router = {key: health['router'][key] for key in ('state', 'message')}
services = [{key: item[key] for key in ('service_id', 'state')} for item in health['services']]
rows = ',\n'.join('    ' + json.dumps(service) for service in services)
print('{\n  "router": ' + json.dumps(router) + ',\n  "services": [\n' + rows + '\n  ]\n}')
print(status)
