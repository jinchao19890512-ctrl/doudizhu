# 試し用の配信（ui-check・shot 用）。python -m http.server は待ち行列（5）があふれて接続を断り、lobby.js や札の絵が抜けるので、これを使う
# 使い方：python test/serve.py 8798 .（リポジトリの直下を配る）
import http.server, functools, sys
class S(http.server.ThreadingHTTPServer): request_queue_size = 256
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[2] if len(sys.argv) > 2 else '.')
h.log_message = lambda *a: None
S(('127.0.0.1', int(sys.argv[1])), h).serve_forever()
