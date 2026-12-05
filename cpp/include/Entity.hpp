#pragma once

#include <string>

namespace ember {

/**
 * Abstract base domain entity providing common identity, summary,
 * and serialization contracts across core platform models.
 */
class Entity {
protected:
    std::string id_;

public:
    explicit Entity(std::string id) : id_(std::move(id)) {}
    virtual ~Entity() = default;

    const std::string& getId() const noexcept { return id_; }

    virtual std::string getSummary() const = 0;
    virtual std::string serializeCsv() const = 0;
};

} // namespace ember
