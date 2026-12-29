SRC = src/main.c
CC ?= gcc

.PHONY: all test

# hamısını yığır
all: build test

build: $(SRC) src/util.h
	$(CC) -o app $(SRC)
	./scripts/post.sh

test: build ## testlər
	python3 tests/run.py
