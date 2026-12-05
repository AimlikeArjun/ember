#pragma once

#include "Entity.hpp"
#include "Exceptions.hpp"

#include <iomanip>
#include <sstream>
#include <string>

namespace ember {

class MenuItem : public Entity {
private:
    std::string name_;
    std::string category_;
    double price_;
    bool vegetarian_;
    bool available_;

public:
    MenuItem(std::string id,
             std::string name,
             std::string category,
             double price,
             bool vegetarian = true,
             bool available = true)
        : Entity(std::move(id)),
          name_(std::move(name)),
          category_(std::move(category)),
          price_(price),
          vegetarian_(vegetarian),
          available_(available) {
        if (id_.empty()) throw ValidationException("Menu item ID cannot be empty.");
        if (name_.empty()) throw ValidationException("Menu item name cannot be empty.");
        if (price_ <= 0.0) throw ValidationException("Menu item price must be positive.");
    }

    ~MenuItem() override = default;

    const std::string& getName() const noexcept { return name_; }
    const std::string& getCategory() const noexcept { return category_; }
    double getPrice() const noexcept { return price_; }
    bool isVegetarian() const noexcept { return vegetarian_; }
    bool isAvailable() const noexcept { return available_; }

    void setName(const std::string& name) {
        if (name.empty()) throw ValidationException("Menu item name cannot be empty.");
        name_ = name;
    }

    void setCategory(const std::string& category) {
        if (category.empty()) throw ValidationException("Category cannot be empty.");
        category_ = category;
    }

    void setPrice(double price) {
        if (price <= 0.0) throw ValidationException("Price must be greater than zero.");
        price_ = price;
    }

    void setAvailable(bool available) noexcept { available_ = available; }

    std::string getSummary() const override {
        std::ostringstream oss;
        oss << "[" << id_ << "] " << name_ << " (" << category_ << ", "
            << (vegetarian_ ? "Veg" : "Non-Veg") << ") - Rs "
            << std::fixed << std::setprecision(2) << price_
            << (available_ ? "" : " [Unavailable]");
        return oss.str();
    }

    std::string serializeCsv() const override {
        std::ostringstream oss;
        oss << id_ << "," << name_ << "," << category_ << ","
            << std::fixed << std::setprecision(2) << price_ << ","
            << (vegetarian_ ? "1" : "0") << ","
            << (available_ ? "1" : "0");
        return oss.str();
    }
};

} // namespace ember
