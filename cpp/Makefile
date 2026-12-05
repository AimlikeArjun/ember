CXX := g++
CXXFLAGS := -std=c++17 -Wall -Wextra -Werror -O2 -Iinclude

CORE_SRCS := src/StorageManager.cpp src/FoodDeliverySystem.cpp
CLI_BIN := bin/ember_cli
TEST_BIN := bin/test_engine

.PHONY: all test clean run

all: $(CLI_BIN)

$(CLI_BIN): $(CORE_SRCS) src/main.cpp
	@mkdir -p bin
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) src/main.cpp -o $(CLI_BIN)

$(TEST_BIN): $(CORE_SRCS) tests/test_engine.cpp
	@mkdir -p bin
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) tests/test_engine.cpp -o $(TEST_BIN)

test: $(TEST_BIN)
	./$(TEST_BIN)

run: $(CLI_BIN)
	./$(CLI_BIN)

clean:
	rm -rf bin data/*.dat data/*.csv data/invoices/*.txt data/reports/*.csv
