#pragma once

#include "Algorithms.hpp"
#include "DiscountStrategy.hpp"
#include "Exceptions.hpp"
#include "Order.hpp"
#include "PaymentMethod.hpp"
#include "Restaurant.hpp"
#include "StorageManager.hpp"

#include <map>
#include <memory>
#include <queue>
#include <stack>
#include <string>
#include <unordered_map>
#include <vector>

namespace ember {

struct PriceChangeRecord {
    std::string restaurantId;
    std::string menuItemId;
    double previousPrice = 0.0;
    double updatedPrice = 0.0;
};

struct SalesReport {
    int totalOrders = 0;
    int completedOrders = 0;
    int activeOrders = 0;
    int cancelledOrders = 0;
    double grossSales = 0.0;
    double totalDiscounts = 0.0;
    double totalGst = 0.0;
    double netRevenue = 0.0;
    double averageOrderValue = 0.0;
};

struct RestaurantRevenueRow {
    std::string restaurantId;
    std::string restaurantName;
    int orderCount = 0;
    double totalRevenue = 0.0;
    double revenueSharePercent = 0.0;
};

class FoodDeliverySystem {
private:
    StorageManager storage_;
    std::vector<Restaurant> restaurants_;
    std::vector<Order> orders_;
    std::unordered_map<std::string, std::unique_ptr<DiscountStrategy>> coupons_;
    std::queue<std::string> dispatchQueue_;
    std::stack<PriceChangeRecord> priceUndoStack_;
    double walletBalance_;
    int orderSequence_;

    void registerDefaultCoupons();
    void seedDefaultData();
    void rebuildDispatchQueue();
    std::string currentTimestamp() const;
    std::string nextOrderId();

public:
    explicit FoodDeliverySystem(const std::string& dataDir = "data", bool loadExisting = true);

    // Restaurant Module
    const Restaurant& addRestaurant(const std::string& name,
                                    const std::string& cuisine,
                                    const std::string& area,
                                    double rating,
                                    int etaMinutes,
                                    double deliveryFee);
    const MenuItem& addMenuItem(const std::string& restaurantId,
                                const std::string& name,
                                const std::string& category,
                                double price,
                                bool vegetarian);
    void updateItemPrice(const std::string& restaurantId,
                         const std::string& itemId,
                         double newPrice);
    bool undoLastPriceUpdate();
    bool removeMenuItem(const std::string& restaurantId, const std::string& itemId);
    void toggleItemAvailability(const std::string& restaurantId, const std::string& itemId);

    // Customer & Discovery Module
    const std::vector<Restaurant>& getRestaurants() const noexcept { return restaurants_; }
    Restaurant& getRestaurantById(const std::string& restaurantId);
    const Restaurant& getRestaurantById(const std::string& restaurantId) const;
    std::vector<Restaurant> getRestaurantsSortedByRating() const;
    std::vector<std::pair<std::string, MenuItem>> searchDishes(const std::string& query) const;

    // Billing & Coupons
    BillBreakdown previewBill(const std::string& restaurantId,
                              const std::vector<std::pair<std::string, int>>& itemQuantities,
                              const std::string& couponCode = "") const;
    std::vector<std::pair<std::string, std::string>> listCoupons() const;

    // Order & Delivery Module
    const Order& placeOrder(const std::string& customerName,
                            const std::string& deliveryAddress,
                            const std::string& restaurantId,
                            const std::vector<std::pair<std::string, int>>& itemQuantities,
                            const std::string& couponCode,
                            PaymentMethod& paymentMethod);
    void cancelOrder(const std::string& orderId);
    OrderStatus advanceDelivery(const std::string& orderId);
    std::string advanceNextQueuedDelivery();
    const Order& getOrderById(const std::string& orderId) const;
    const std::vector<Order>& getOrders() const noexcept { return orders_; }
    std::size_t pendingDispatchCount() const noexcept { return dispatchQueue_.size(); }

    // Wallet & Persistence
    double getWalletBalance() const noexcept { return walletBalance_; }
    double& getWalletBalanceRef() noexcept { return walletBalance_; }
    void topUpWallet(double amount);
    std::string saveInvoiceToDisk(const std::string& orderId) const;
    void saveAll() const;

    // Reports & Analytics
    SalesReport generateSalesReport() const;
    std::vector<RestaurantRevenueRow> generateRestaurantRevenueReport() const;
    std::string exportSalesReport() const;
};

} // namespace ember
