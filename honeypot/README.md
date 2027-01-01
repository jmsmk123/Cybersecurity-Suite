# Honeypot

A local honeypot wired to [Trapman](https://github.com/colombo-77/Trapman) 1.0.5 (`9cbfd14`). Trapman is the maze. This folder starts it on this machine and keeps both listeners on loopback.

Trapman is a low-interaction honeynet. There is no shell and no real system behind the pages. It is Apache-2.0, written by Champike Munasinghe. See `trapman/LICENSE` and `trapman/NOTICE`.

## Run

On Windows, from this folder:

```powershell
.\start.ps1
```

On Linux, including a VM:

```sh
chmod +x start.sh
./start.sh
```

`./start.sh --token` makes a new dashboard token.

- Maze: http://127.0.0.1:8088
- Dashboard: http://127.0.0.1:9091

Windows does not resolve `tarnwick.localhost`, so open the maze by that IP address. The first start in an interactive terminal prints a dashboard token. Paste it once. To make another:

```powershell
.\start.ps1 -Token
```

Pages inside the maze link to names such as `api.tarnwick.localhost`. Those names work after an elevated start:

```powershell
.\start.ps1 -WithDns
```

That start answers `*.tarnwick.localhost` from `127.0.0.1` and points Windows at that resolver only for this name. Closing the script removes the name rule and stops the resolver.

`start.ps1` forces `TRAP_HOST` and `DASH_HOST` to `127.0.0.1`. It turns on `TRAP_COMPACT=1` so the fake company stays at a realistic size. It does not enable full request capture.

## Clone on a VM

```sh
git clone https://github.com/jmsmk123/Cybersecurity-Suite.git
cd Cybersecurity-Suite/honeypot
chmod +x start.sh
./start.sh
```

Node.js 20 or newer is required. The maze listens on `127.0.0.1` inside the VM. From your own computer, reach it with a tunnel:

```sh
ssh -L 8088:127.0.0.1:8088 -L 9091:127.0.0.1:9091 user@vm
```

## Layout

| Path | Role |
|---|---|
| `trapman/` | Upstream clone. Do not edit it in place. Update with `git pull` inside that folder. |
| `start.ps1` | Windows launcher. |
| `start.sh` | Linux launcher. |
| `local-dns.js` | Loopback resolver for `*.tarnwick.localhost`. |

Logs and the generated secret stay in `trapman/data/` after the first start.

## Safety

This setup is for a machine you control. It does not open the honeypot on a public address. Putting it on the internet needs a spare host, a spare domain, and outbound traffic blocked. Follow `trapman/README.md` before doing that. Do not point the maze at a network you do not own.
