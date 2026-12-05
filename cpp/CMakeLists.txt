cmake_minimum_required(VERSION 3.16)
project(EmberEngine VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(ember_core STATIC
    src/StorageManager.cpp
    src/FoodDeliverySystem.cpp
)
target_include_directories(ember_core PUBLIC include)

add_executable(ember_cli src/main.cpp)
target_link_libraries(ember_cli PRIVATE ember_core)

add_executable(test_engine tests/test_engine.cpp)
target_link_libraries(test_engine PRIVATE ember_core)
