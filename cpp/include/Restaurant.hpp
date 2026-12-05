#pragma once

#include "Entity.hpp"
#include "Exceptions.hpp"
#include "MenuItem.hpp"

#include <algorithm>
#include <iomanip>
#include <sstream>
#include <string>
#include <vector>

namespace ember {

class Restaurant : public Entity {
private:
    std::string name_;
    std::string cuisine_;
    std::string area_;
    double rating_;
    int etaMinutes_;
    double deliveryFee_;
    std::vector<MenuItem> menu_;

public:
    Restaurant(std::string id,
               std::string name,
               std::string cuisine,
               std::string area,
               double rating = 4.6,
               int etaMinutes = 25,
               double deliveryFee = 45.0)
        : Entity(std::move(id)),
          name_(std::move(name)),
          cuisine_(std::move(cuisine)),
          area_(std::move(area)),
          rating_(rating),
          etaMinutes_(etaMinutes),
          deliveryFee_(deliveryFee) {
        if (id_.empty()) throw ValidationException("Restaurant ID cannot be empty.");
        if (name_.empty()) throw ValidationException("Restaurant name cannot be empty.");
        if (rating_ < 0.0 || rating_ > 5.0) throw ValidationException("Rating must be between 0.0 and 5.0.");
        if (etaMinutes_ <= 0) throw ValidationException("ETA must be positive.");
        if (deliveryFee_ < 0.0) throw ValidationException("Delivery fee cannot be negative.");
    }

    ~Restaurant() override = default;

    const std::string& getName() const noexcept { return name_; }
    const std::string& getCuisine() const noexcept { return cuisine_; }
    const std::string& getArea() const noexcept { return area_; }
    double getRating() const noexcept { return rating_; }
    int getEtaMinutes() const noexcept { return etaMinutes_; }
    double getDeliveryFee() const noexcept { return deliveryFee_; }
    const std::vector<MenuItem>& getMenu() const noexcept { return menu_; }
    std::vector<MenuItem>& getMenuMutable() noexcept { return menu_; }

    void addMenuItem(const MenuItem& item) {
        for (const auto& existing : menu_) {
            if (existing.getId() == item.getId()) {
                throw ValidationException("Duplicate menu item ID: " + item.getId());
            }
        }
        menu_.push_back(item);
    }

    bool removeMenuItem(const std::string& itemId) {
        auto it = std::remove_if(menu_.begin(), menu_.end(),
                                 [&itemId](const MenuItem& m) { return m.getId() == itemId; });
        if (it == menu_.end()) return false;
        menu_.erase(it, menu_.end());
        return true;
    }

    MenuItem& findMenuItem(const std::string& itemId) {
        for (auto& item : menu_) {
            if (item.getId() == itemId) return item;
        }
        throw NotFoundException("Menu item " + itemId + " not found in " + name_);
    }

    const MenuItem& findMenuItem(const std::string& itemId) const {
        for (const auto& item : menu_) {
            if (item.getId() == itemId) return item;
        }
        throw NotFoundException("Menu item " + itemId + " not found in " + name_);
    }

    double updateItemPrice(const std::string& itemId, double newPrice) {
        MenuItem& item = findMenuItem(itemId);
        double previousPrice = item.getPrice();
        item.setPrice(newPrice);
        return previousPrice;
    }

    std::string getSummary() const override {
        std::ostringstream oss;
        oss << "[" << id_ << "] " << name_ << " | " << cuisine_ << " | "
            << std::fixed << std::setprecision(1) << rating_ << "* | "
            << etaMinutes_ << " min | " << menu_.size() << " dishes";
        return oss.str();
    }

    std::string serializeCsv() const override {
        std::ostringstream oss;
        oss << id_ << "," << name_ << "," << cuisine_ << "," << area_ << ","
            << std::fixed << std::setprecision(1) << rating_ << ","
            << etaMinutes_ << "," << std::setprecision(2) << deliveryFee_;
        return oss.str();
    }
};

} // namespace ember
