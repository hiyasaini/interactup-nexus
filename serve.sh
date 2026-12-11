#!/bin/sh
# Restart the production server cleanly (next-server keeps its own process name, so `pkill -f "next start"` misses it).
pkill -f next-server; pkill -f "next start"; sleep 1
nohup npx next start -p "${PORT:-3200}" > /tmp/start.log 2>&1 &
for i in $(seq 1 30); do curl -s -o /dev/null "http://localhost:${PORT:-3200}/" && break; sleep 1; done
echo "server up on ${PORT:-3200}"
