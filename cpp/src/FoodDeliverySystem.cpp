#include "FoodDeliverySystem.hpp"

#include <algorithm>
#include <cmath>
#include <ctime>
#include <iomanip>
#include <sstream>

namespace ember {

namespace {
double roundCurrency(double val) {
    return std::round(val * 100.0) / 100.0;
}

std::string toUpper(const std::string& input) {
    std::string out = input;
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char c) { return static_cast<char>(std::toupper(c)); });
    return out;
}
} // namespace

FoodDeliverySystem::FoodDeliverySystem(const std::string& dataDir, bool loadExisting)
    : storage_(dataDir), walletBalance_(4500.0), orderSequence_(2401) {
    registerDefaultCoupons();
    if (loadExisting) {
        restaurants_ = storage_.loadRestaurantsBinary();
        orders_ = storage_.loadOrdersBinary();
    }
    if (restaurants_.empty()) {
        seedDefaultData();
        saveAll();
    } else {
        orderSequence_ = 2401 + static_cast<int>(orders_.size());
        rebuildDispatchQueue();
    }
}

void FoodDeliverySystem::registerDefaultCoupons() {
    coupons_.clear();
    coupons_["EMBER20"] = std::make_unique<PercentageDiscount>("EMBER20", 20.0, 500.0, 300.0);
    coupons_["GOLD150"] = std::make_unique<FlatDiscount>("GOLD150", 150.0, 700.0);
    coupons_["FIRST25"] = std::make_unique<PercentageDiscount>("FIRST25", 25.0, 400.0, 250.0);
    coupons_["FREEDEL"] = std::make_unique<FreeDeliveryDiscount>("FREEDEL", 350.0);
}

void FoodDeliverySystem::seedDefaultData() {
    restaurants_.clear();

    Restaurant r1("R101", "Charcoal Atelier", "Open-Flame Grill", "Indiranagar", 4.9, 24, 45.0);
    r1.addMenuItem(MenuItem("M101", "Smoked Tandoor Skewers", "Grill", 540.0, false));
    r1.addMenuItem(MenuItem("M102", "Charred Paneer Tikka", "Grill", 440.0, true));
    r1.addMenuItem(MenuItem("M103", "Ember Wagyu Smash Burger", "Mains", 620.0, false));
    r1.addMenuItem(MenuItem("M104", "Roasted Garlic Flatbread", "Breads", 220.0, true));

    Restaurant r2("R102", "Saffron Table", "Royal Indian", "Koramangala", 4.8, 28, 40.0);
    r2.addMenuItem(MenuItem("M201", "Royal Saffron Curry Bowl", "Curries", 520.0, true));
    r2.addMenuItem(MenuItem("M202", "Hyderabadi Dum Biryani", "Rice", 580.0, false));
    r2.addMenuItem(MenuItem("M203", "Black Dal Bukhara", "Curries", 410.0, true));
    r2.addMenuItem(MenuItem("M204", "Ghee Blistered Garlic Naan", "Breads", 140.0, true));

    Restaurant r3("R103", "Kuro Broth House", "Artisan Ramen", "Lavelle Road", 4.9, 22, 50.0);
    r3.addMenuItem(MenuItem("M301", "Smoked Tonkotsu Ramen", "Ramen", 640.0, false));
    r3.addMenuItem(MenuItem("M302", "Black Garlic Miso Ramen", "Ramen", 540.0, true));
    r3.addMenuItem(MenuItem("M303", "Charcoal Chili Gyoza", "Small Plates", 360.0, true));

    Restaurant r4("R104", "Forno Brasa", "Wood-Fired Italian", "Church Street", 4.7, 26, 45.0);
    r4.addMenuItem(MenuItem("M401", "Burrata Chili Honey Pizza", "Pizza", 680.0, true));
    r4.addMenuItem(MenuItem("M402", "Brown Butter Truffle Gnocchi", "Pasta", 590.0, true));
    r4.addMenuItem(MenuItem("M403", "Smoked Calabrian Diavola", "Pizza", 710.0, false));

    Restaurant r5("R105", "Cacao & Gold", "Espresso Patisserie", "UB City", 4.9, 18, 35.0);
    r5.addMenuItem(MenuItem("M501", "Molten Espresso Gold Tart", "Desserts", 420.0, true));
    r5.addMenuItem(MenuItem("M502", "Saffron Cold Brew Elixir", "Beverages", 290.0, true));
    r5.addMenuItem(MenuItem("M503", "Salted Amber Tiramisu", "Desserts", 380.0, true));

    restaurants_.push_back(std::move(r1));
    restaurants_.push_back(std::move(r2));
    restaurants_.push_back(std::move(r3));
    restaurants_.push_back(std::move(r4));
    restaurants_.push_back(std::move(r5));
}

void FoodDeliverySystem::rebuildDispatchQueue() {
    while (!dispatchQueue_.empty()) dispatchQueue_.pop();
    for (const auto& o : orders_) {
        if (o.getStatus() != OrderStatus::Delivered && o.getStatus() != OrderStatus::Cancelled) {
            dispatchQueue_.push(o.getId());
        }
    }
}

std::string FoodDeliverySystem::currentTimestamp() const {
    std::time_t now = std::time(nullptr);
    std::tm tmBuf{};
    localtime_r(&now, &tmBuf);
    std::ostringstream oss;
    oss << std::put_time(&tmBuf, "%Y-%m-%d %H:%M");
    return oss.str();
}

std::string FoodDeliverySystem::nextOrderId() {
    std::ostringstream oss;
    oss << "EMB-" << orderSequence_++;
    return oss.str();
}

const Restaurant& FoodDeliverySystem::addRestaurant(const std::string& name,
                                                    const std::string& cuisine,
                                                    const std::string& area,
                                                    double rating,
                                                    int etaMinutes,
                                                    double deliveryFee) {
    std::string id = "R" + std::to_string(101 + static_cast<int>(restaurants_.size()));
    restaurants_.emplace_back(id, name, cuisine, area, rating, etaMinutes, deliveryFee);
    saveAll();
    return restaurants_.back();
}

const MenuItem& FoodDeliverySystem::addMenuItem(const std::string& restaurantId,
                                                const std::string& name,
                                                const std::string& category,
                                                double price,
                                                bool vegetarian) {
    Restaurant& rest = getRestaurantById(restaurantId);
    std::string itemId = "M" + restaurantId.substr(1) + std::to_string(rest.getMenu().size() + 1);
    rest.addMenuItem(MenuItem(itemId, name, category, price, vegetarian, true));
    saveAll();
    return rest.getMenu().back();
}

void FoodDeliverySystem::updateItemPrice(const std::string& restaurantId,
                                         const std::string& itemId,
                                         double newPrice) {
    Restaurant& rest = getRestaurantById(restaurantId);
    double prevPrice = rest.updateItemPrice(itemId, newPrice);
    priceUndoStack_.push(PriceChangeRecord{restaurantId, itemId, prevPrice, newPrice});
    saveAll();
}

bool FoodDeliverySystem::undoLastPriceUpdate() {
    if (priceUndoStack_.empty()) return false;
    PriceChangeRecord rec = priceUndoStack_.top();
    priceUndoStack_.pop();
    Restaurant& rest = getRestaurantById(rec.restaurantId);
    rest.updateItemPrice(rec.menuItemId, rec.previousPrice);
    saveAll();
    return true;
}

bool FoodDeliverySystem::removeMenuItem(const std::string& restaurantId, const std::string& itemId) {
    Restaurant& rest = getRestaurantById(restaurantId);
    bool removed = rest.removeMenuItem(itemId);
    if (removed) saveAll();
    return removed;
}

void FoodDeliverySystem::toggleItemAvailability(const std::string& restaurantId, const std::string& itemId) {
    Restaurant& rest = getRestaurantById(restaurantId);
    MenuItem& item = rest.findMenuItem(itemId);
    item.setAvailable(!item.isAvailable());
    saveAll();
}

Restaurant& FoodDeliverySystem::getRestaurantById(const std::string& restaurantId) {
    std::vector<Restaurant*> ptrs;
    ptrs.reserve(restaurants_.size());
    for (auto& r : restaurants_) ptrs.push_back(&r);
    algorithms::mergeSort(ptrs, [](const Restaurant* a, const Restaurant* b) {
        return a->getId() < b->getId();
    });
    int idx = algorithms::binarySearchByKey(ptrs, restaurantId,
                                            [](const Restaurant* r) { return r->getId(); });
    if (idx < 0) {
        throw NotFoundException("Restaurant " + restaurantId + " does not exist.");
    }
    return *ptrs[static_cast<std::size_t>(idx)];
}

const Restaurant& FoodDeliverySystem::getRestaurantById(const std::string& restaurantId) const {
    for (const auto& r : restaurants_) {
        if (r.getId() == restaurantId) return r;
    }
    throw NotFoundException("Restaurant " + restaurantId + " does not exist.");
}

std::vector<Restaurant> FoodDeliverySystem::getRestaurantsSortedByRating() const {
    std::vector<Restaurant> sorted = restaurants_;
    algorithms::mergeSort(sorted, [](const Restaurant& a, const Restaurant& b) {
        if (a.getRating() != b.getRating()) return a.getRating() > b.getRating();
        return a.getEtaMinutes() < b.getEtaMinutes();
    });
    return sorted;
}

std::vector<std::pair<std::string, MenuItem>> FoodDeliverySystem::searchDishes(const std::string& query) const {
    std::vector<std::pair<std::string, MenuItem>> matches;
    for (const auto& rest : restaurants_) {
        for (const auto& item : rest.getMenu()) {
            if (algorithms::containsCaseInsensitive(item.getName(), query) ||
                algorithms::containsCaseInsensitive(item.getCategory(), query) ||
                algorithms::containsCaseInsensitive(rest.getName(), query)) {
                matches.emplace_back(rest.getName(), item);
            }
        }
    }
    algorithms::mergeSort(matches, [](const auto& a, const auto& b) {
        return a.second.getPrice() < b.second.getPrice();
    });
    return matches;
}

BillBreakdown FoodDeliverySystem::previewBill(const std::string& restaurantId,
                                              const std::vector<std::pair<std::string, int>>& itemQuantities,
                                              const std::string& couponCode) const {
    if (itemQuantities.empty()) {
        throw ValidationException("At least one menu item is required to compute a bill.");
    }
    const Restaurant& rest = getRestaurantById(restaurantId);
    BillBreakdown bill;

    for (const auto& [itemId, qty] : itemQuantities) {
        if (qty <= 0) throw ValidationException("Quantity must be positive.");
        const MenuItem& item = rest.findMenuItem(itemId);
        if (!item.isAvailable()) {
            throw ValidationException("Dish currently unavailable: " + item.getName());
        }
        bill.subtotal += item.getPrice() * static_cast<double>(qty);
    }

    bill.subtotal = roundCurrency(bill.subtotal);
    double effectiveDelivery = bill.subtotal >= 1200.0 ? 0.0 : rest.getDeliveryFee();

    if (!couponCode.empty()) {
        std::string normalized = toUpper(couponCode);
        auto it = coupons_.find(normalized);
        if (it == coupons_.end()) {
            throw InvalidCouponException("Unknown coupon code: " + couponCode);
        }
        DiscountResult res = it->second->apply(bill.subtotal, effectiveDelivery);
        bill.discount = roundCurrency(res.foodDiscount);
        effectiveDelivery = std::max(0.0, effectiveDelivery - res.deliveryDiscount);
        bill.couponCode = normalized;
    }

    double taxable = std::max(0.0, bill.subtotal - bill.discount);
    bill.gstAmount = roundCurrency(taxable * bill.gstRate);
    bill.deliveryFee = roundCurrency(effectiveDelivery);
    bill.platformFee = 10.0;
    bill.grandTotal = roundCurrency(taxable + bill.gstAmount + bill.deliveryFee + bill.platformFee);
    return bill;
}

std::vector<std::pair<std::string, std::string>> FoodDeliverySystem::listCoupons() const {
    std::vector<std::pair<std::string, std::string>> list;
    for (const auto& [code, strategy] : coupons_) {
        list.emplace_back(code, strategy->describe());
    }
    algorithms::mergeSort(list, [](const auto& a, const auto& b) { return a.first < b.first; });
    return list;
}

const Order& FoodDeliverySystem::placeOrder(const std::string& customerName,
                                            const std::string& deliveryAddress,
                                            const std::string& restaurantId,
                                            const std::vector<std::pair<std::string, int>>& itemQuantities,
                                            const std::string& couponCode,
                                            PaymentMethod& paymentMethod) {
    if (customerName.empty()) throw ValidationException("Customer name is required.");
    if (deliveryAddress.empty()) throw ValidationException("Delivery address is required.");

    const Restaurant& rest = getRestaurantById(restaurantId);
    BillBreakdown bill = previewBill(restaurantId, itemQuantities, couponCode);

    std::vector<OrderItem> orderItems;
    orderItems.reserve(itemQuantities.size());
    for (const auto& [itemId, qty] : itemQuantities) {
        const MenuItem& item = rest.findMenuItem(itemId);
        orderItems.push_back(OrderItem{item.getId(), item.getName(), item.getPrice(), qty});
    }

    static const std::vector<std::string> couriers = {"Rohan M.", "Aarav K.", "Kabir S.", "Vikram D."};
    std::string courier = couriers[orders_.size() % couriers.size()];

    PaymentReceipt receipt = paymentMethod.process(bill.grandTotal, orderSequence_);
    std::string orderId = nextOrderId();

    orders_.emplace_back(orderId,
                         customerName,
                         deliveryAddress,
                         rest.getId(),
                         rest.getName(),
                         std::move(orderItems),
                         std::move(bill),
                         receipt.methodName,
                         receipt.transactionId,
                         currentTimestamp(),
                         courier,
                         rest.getEtaMinutes(),
                         OrderStatus::Confirmed);

    dispatchQueue_.push(orderId);
    storage_.writeInvoiceFile(orders_.back());
    saveAll();
    return orders_.back();
}

void FoodDeliverySystem::cancelOrder(const std::string& orderId) {
    for (auto& order : orders_) {
        if (order.getId() == orderId) {
            order.cancel();
            if (order.getPaymentMethod() != "Cash on Delivery") {
                walletBalance_ = roundCurrency(walletBalance_ + order.getBill().grandTotal);
            }
            rebuildDispatchQueue();
            saveAll();
            return;
        }
    }
    throw NotFoundException("Order " + orderId + " not found.");
}

OrderStatus FoodDeliverySystem::advanceDelivery(const std::string& orderId) {
    for (auto& order : orders_) {
        if (order.getId() == orderId) {
            order.advanceStatus();
            rebuildDispatchQueue();
            saveAll();
            return order.getStatus();
        }
    }
    throw NotFoundException("Order " + orderId + " not found.");
}

std::string FoodDeliverySystem::advanceNextQueuedDelivery() {
    while (!dispatchQueue_.empty()) {
        std::string frontId = dispatchQueue_.front();
        dispatchQueue_.pop();
        for (auto& order : orders_) {
            if (order.getId() == frontId &&
                order.getStatus() != OrderStatus::Delivered &&
                order.getStatus() != OrderStatus::Cancelled) {
                order.advanceStatus();
                if (order.getStatus() != OrderStatus::Delivered) {
                    dispatchQueue_.push(frontId);
                }
                saveAll();
                return frontId + " -> " + orderStatusToString(order.getStatus());
            }
        }
    }
    throw OrderStateException("No active orders in delivery queue.");
}

const Order& FoodDeliverySystem::getOrderById(const std::string& orderId) const {
    for (const auto& o : orders_) {
        if (o.getId() == orderId) return o;
    }
    throw NotFoundException("Order " + orderId + " not found.");
}

void FoodDeliverySystem::topUpWallet(double amount) {
    if (amount <= 0.0) throw ValidationException("Top-up amount must be positive.");
    walletBalance_ = roundCurrency(walletBalance_ + amount);
}

std::string FoodDeliverySystem::saveInvoiceToDisk(const std::string& orderId) const {
    const Order& order = getOrderById(orderId);
    return storage_.writeInvoiceFile(order);
}

void FoodDeliverySystem::saveAll() const {
    storage_.saveRestaurantsBinary(restaurants_);
    storage_.saveOrdersBinary(orders_);
    storage_.exportCatalogCsv(restaurants_);
}

SalesReport FoodDeliverySystem::generateSalesReport() const {
    SalesReport report;
    report.totalOrders = static_cast<int>(orders_.size());

    int nonCancelled = 0;
    for (const auto& o : orders_) {
        if (o.getStatus() == OrderStatus::Cancelled) {
            report.cancelledOrders++;
            continue;
        }
        nonCancelled++;
        if (o.getStatus() == OrderStatus::Delivered) {
            report.completedOrders++;
        } else {
            report.activeOrders++;
        }
        report.grossSales += o.getBill().subtotal;
        report.totalDiscounts += o.getBill().discount;
        report.totalGst += o.getBill().gstAmount;
        report.netRevenue += o.getBill().grandTotal;
    }

    report.grossSales = roundCurrency(report.grossSales);
    report.totalDiscounts = roundCurrency(report.totalDiscounts);
    report.totalGst = roundCurrency(report.totalGst);
    report.netRevenue = roundCurrency(report.netRevenue);
    report.averageOrderValue = nonCancelled > 0 ? roundCurrency(report.netRevenue / nonCancelled) : 0.0;
    return report;
}

std::vector<RestaurantRevenueRow> FoodDeliverySystem::generateRestaurantRevenueReport() const {
    std::map<std::string, RestaurantRevenueRow> byRestaurant;
    for (const auto& r : restaurants_) {
        byRestaurant[r.getId()] = RestaurantRevenueRow{r.getId(), r.getName(), 0, 0.0, 0.0};
    }

    double grandRevenue = 0.0;
    for (const auto& o : orders_) {
        if (o.getStatus() == OrderStatus::Cancelled) continue;
        auto& row = byRestaurant[o.getRestaurantId()];
        if (row.restaurantId.empty()) {
            row.restaurantId = o.getRestaurantId();
            row.restaurantName = o.getRestaurantName();
        }
        row.orderCount++;
        row.totalRevenue = roundCurrency(row.totalRevenue + o.getBill().grandTotal);
        grandRevenue += o.getBill().grandTotal;
    }

    std::vector<RestaurantRevenueRow> rows;
    rows.reserve(byRestaurant.size());
    for (auto& [_, row] : byRestaurant) {
        row.revenueSharePercent = grandRevenue > 0.0 ? roundCurrency((row.totalRevenue / grandRevenue) * 100.0) : 0.0;
        rows.push_back(std::move(row));
    }

    algorithms::mergeSort(rows, [](const RestaurantRevenueRow& a, const RestaurantRevenueRow& b) {
        return a.totalRevenue > b.totalRevenue;
    });
    return rows;
}

std::string FoodDeliverySystem::exportSalesReport() const {
    return storage_.exportSalesReportCsv(orders_);
}

} // namespace ember
