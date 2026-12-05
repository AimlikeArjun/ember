#pragma once

#include "Order.hpp"
#include "Restaurant.hpp"

#include <string>
#include <vector>

namespace ember {

/**
 * Handles binary persistence (.dat) and text/CSV exports (.csv, invoice .txt)
 * for restaurants, menus, orders, invoices, and sales reports.
 */
class StorageManager {
private:
    std::string dataDir_;

    static void writeString(std::ostream& os, const std::string& str);
    static std::string readString(std::istream& is);

public:
    explicit StorageManager(std::string dataDir = "data");

    void ensureDirectories() const;

    void saveRestaurantsBinary(const std::vector<Restaurant>& restaurants) const;
    std::vector<Restaurant> loadRestaurantsBinary() const;

    void saveOrdersBinary(const std::vector<Order>& orders) const;
    std::vector<Order> loadOrdersBinary() const;

    void exportCatalogCsv(const std::vector<Restaurant>& restaurants) const;
    std::string writeInvoiceFile(const Order& order) const;
    std::string exportSalesReportCsv(const std::vector<Order>& orders) const;

    const std::string& getDataDir() const noexcept { return dataDir_; }
};

} // namespace ember
