"""Start the local API and frontend and stop both when either exits."""
import os
import signal
import subprocess
import sys
from contextlib import ExitStack
from time import sleep


def stop(process):
    if process.poll() is not None:
        return
    # Signal the process group so npm's child Vite server shuts down too.
    os.killpg(process.pid, signal.SIGTERM)
    try:
        process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()


def main():
    with ExitStack() as cleanup:
        processes = []
        for command in ([sys.executable, "-m", "backend.server"], ["npm", "--prefix", "frontend", "run", "dev"]):
            process = subprocess.Popen(command, start_new_session=True)
            processes.append(process)
            cleanup.callback(stop, process)
        try:
            while all(process.poll() is None for process in processes):
                sleep(0.2)
            return next((process.returncode for process in processes if process.returncode is not None), 1)
        except KeyboardInterrupt:
            return 0


if __name__ == "__main__":
    sys.exit(main())
