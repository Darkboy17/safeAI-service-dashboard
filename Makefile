.PHONY: dev test

dev:
	npm --prefix frontend ci --no-audit --no-fund
	python3 dev.py

test:
	python3 -m unittest discover -s backend
	npm --prefix frontend run build
