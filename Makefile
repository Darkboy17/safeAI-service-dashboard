.PHONY: dev test

PYTHON := .venv/bin/python
BACKEND_DEPS := .venv/.backend-deps

dev: $(BACKEND_DEPS)
	npm --prefix frontend ci --no-audit --no-fund
	$(PYTHON) dev.py

$(PYTHON):
	python3 -m venv .venv

$(BACKEND_DEPS): backend/requirements.txt | $(PYTHON)
	$(PYTHON) -m pip install --no-cache-dir -r backend/requirements.txt
	touch $@

test: $(BACKEND_DEPS)
	$(PYTHON) -m unittest discover -s backend
	npm --prefix frontend run build
