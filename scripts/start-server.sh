#!/bin/bash
# Start the production Next.js server in a fully detached way
cd /home/z/my-project

# Kill any existing server
pkill -f "next-server" 2>/dev/null
pkill -f "node.*server.js" 2>/dev/null
sleep 2

# Use Python to spawn a fully detached process (double-fork)
python3 -c "
import os
import sys
from subprocess import Popen

# Double-fork to fully detach
pid = os.fork()
if pid > 0:
    # Parent - exit immediately
    sys.exit(0)

# Child - become session leader
os.setsid()

# Second fork
pid = os.fork()
if pid > 0:
    sys.exit(0)

# Grandchild - now fully detached
# Redirect stdio
sys.stdout.flush()
sys.stderr.flush()
with open('/dev/null', 'rb') as f:
    os.dup2(f.fileno(), 0)
with open('/home/z/my-project/server.log', 'ab') as f:
    os.dup2(f.fileno(), 1)
    os.dup2(f.fileno(), 2)

# Set env and exec
env = os.environ.copy()
env['PORT'] = '3000'
env['HOSTNAME'] = '0.0.0.0'
env['NODE_ENV'] = 'production'

Popen(
    ['node', '/home/z/my-project/.next/standalone/server.js'],
    cwd='/home/z/my-project',
    env=env,
)
"
echo "Server starting..."
sleep 3
ps aux | grep -E "node.*server" | grep -v grep | head -3
ss -tlnp 2>/dev/null | grep :3000
