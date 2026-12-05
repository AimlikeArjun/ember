#pragma once

#include <stdexcept>
#include <string>

namespace ember {

class EmberException : public std::runtime_error {
public:
    explicit EmberException(const std::string& message)
        : std::runtime_error(message) {}
};

class ValidationException : public EmberException {
public:
    explicit ValidationException(const std::string& message)
        : EmberException("Validation error: " + message) {}
};

class NotFoundException : public EmberException {
public:
    explicit NotFoundException(const std::string& message)
        : EmberException("Not found: " + message) {}
};

class InvalidCouponException : public EmberException {
public:
    explicit InvalidCouponException(const std::string& message)
        : EmberException("Coupon error: " + message) {}
};

class OrderStateException : public EmberException {
public:
    explicit OrderStateException(const std::string& message)
        : EmberException("Order state error: " + message) {}
};

class StorageException : public EmberException {
public:
    explicit StorageException(const std::string& message)
        : EmberException("Storage error: " + message) {}
};

} // namespace ember
