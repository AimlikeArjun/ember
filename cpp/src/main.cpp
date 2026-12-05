#include "FoodDeliverySystem.hpp"

#include <iomanip>
#include <iostream>
#include <limits>
#include <memory>
#include <string>
#include <vector>

using namespace ember;

namespace {

const char* AMBER = "\033[38;5;208m";
const char* GOLD  = "\033[38;5;221m";
const char* IVORY = "\033[38;5;255m";
const char* MUTED = "\033[38;5;245m";
const char* RESET = "\033[0m";

void printHeader(const std::string& title) {
    std::cout << "\n" << GOLD << "==========================================================\n"
              << "  " << title << "\n"
              << "==========================================================" << RESET << "\n";
}

std::string readLine(const std::string& prompt) {
    std::cout << IVORY << prompt << RESET;
    std::string line;
    std::getline(std::cin, line);
    return line;
}

int readInt(const std::string& prompt) {
    while (true) {
        std::string raw = readLine(prompt);
        try {
            return std::stoi(raw);
        } catch (...) {
            std::cout << AMBER << "Please enter a valid integer.\n" << RESET;
        }
    }
}

double readDouble(const std::string& prompt) {
    while (true) {
        std::string raw = readLine(prompt);
        try {
            return std::stod(raw);
        } catch (...) {
            std::cout << AMBER << "Please enter a valid number.\n" << RESET;
        }
    }
}

void handleRestaurantModule(FoodDeliverySystem& app) {
    while (true) {
        printHeader("RESTAURANT STUDIO");
        std::cout << "1. List Restaurants & Menus\n"
                  << "2. Add Restaurant\n"
                  << "3. Add Menu Item\n"
                  << "4. Update Item Price\n"
                  << "5. Undo Last Price Update\n"
                  << "6. Toggle Dish Availability\n"
                  << "7. Remove Menu Item\n"
                  << "0. Back\n";
        int choice = readInt("Select: ");
        if (choice == 0) return;

        try {
            if (choice == 1) {
                for (const auto& r : app.getRestaurants()) {
                    std::cout << "\n" << GOLD << r.getSummary() << RESET << "\n";
                    for (const auto& m : r.getMenu()) {
                        std::cout << "   - " << m.getSummary() << "\n";
                    }
                }
            } else if (choice == 2) {
                std::string name = readLine("Restaurant name: ");
                std::string cuisine = readLine("Cuisine: ");
                std::string area = readLine("Neighborhood: ");
                double rating = readDouble("Rating (0-5): ");
                int eta = readInt("Delivery ETA (minutes): ");
                double fee = readDouble("Delivery fee (Rs): ");
                const auto& r = app.addRestaurant(name, cuisine, area, rating, eta, fee);
                std::cout << GOLD << "Added " << r.getSummary() << RESET << "\n";
            } else if (choice == 3) {
                std::string restId = readLine("Restaurant ID (e.g., R101): ");
                std::string name = readLine("Dish name: ");
                std::string cat = readLine("Category: ");
                double price = readDouble("Price (Rs): ");
                int veg = readInt("Vegetarian? (1=Yes, 0=No): ");
                const auto& item = app.addMenuItem(restId, name, cat, price, veg == 1);
                std::cout << GOLD << "Added " << item.getSummary() << RESET << "\n";
            } else if (choice == 4) {
                std::string restId = readLine("Restaurant ID: ");
                std::string itemId = readLine("Menu Item ID: ");
                double price = readDouble("New Price (Rs): ");
                app.updateItemPrice(restId, itemId, price);
                std::cout << GOLD << "Price updated and saved.\n" << RESET;
            } else if (choice == 5) {
                if (app.undoLastPriceUpdate()) {
                    std::cout << GOLD << "Reverted last price change.\n" << RESET;
                } else {
                    std::cout << MUTED << "No price changes to undo.\n" << RESET;
                }
            } else if (choice == 6) {
                std::string restId = readLine("Restaurant ID: ");
                std::string itemId = readLine("Menu Item ID: ");
                app.toggleItemAvailability(restId, itemId);
                std::cout << GOLD << "Availability toggled.\n" << RESET;
            } else if (choice == 7) {
                std::string restId = readLine("Restaurant ID: ");
                std::string itemId = readLine("Menu Item ID: ");
                bool removed = app.removeMenuItem(restId, itemId);
                std::cout << (removed ? "Menu item removed.\n" : "Item not found.\n");
            }
        } catch (const EmberException& ex) {
            std::cout << AMBER << ex.what() << RESET << "\n";
        }
    }
}

void handleCustomerModule(FoodDeliverySystem& app) {
    while (true) {
        printHeader("DISCOVER & ORDER");
        std::cout << "1. Browse Top-Rated Restaurants\n"
                  << "2. Search Dishes\n"
                  << "3. View Active Coupons\n"
                  << "4. Place New Order\n"
                  << "5. Cancel Active Order\n"
                  << "6. View / Top Up Ember Wallet (Balance: Rs "
                  << std::fixed << std::setprecision(2) << app.getWalletBalance() << ")\n"
                  << "0. Back\n";
        int choice = readInt("Select: ");
        if (choice == 0) return;

        try {
            if (choice == 1) {
                for (const auto& r : app.getRestaurantsSortedByRating()) {
                    std::cout << "\n" << GOLD << r.getSummary() << RESET << "\n";
                    for (const auto& m : r.getMenu()) {
                        std::cout << "   " << m.getSummary() << "\n";
                    }
                }
            } else if (choice == 2) {
                std::string q = readLine("Search dish, category, or kitchen: ");
                auto results = app.searchDishes(q);
                if (results.empty()) {
                    std::cout << MUTED << "No matching dishes found.\n" << RESET;
                } else {
                    for (const auto& [restName, dish] : results) {
                        std::cout << "  " << dish.getSummary() << "  @ " << GOLD << restName << RESET << "\n";
                    }
                }
            } else if (choice == 3) {
                for (const auto& [code, desc] : app.listCoupons()) {
                    std::cout << "  " << AMBER << std::setw(12) << std::left << code << RESET << desc << "\n";
                }
            } else if (choice == 4) {
                std::string customer = readLine("Customer name: ");
                std::string address = readLine("Delivery address: ");
                std::string restId = readLine("Restaurant ID (e.g., R101): ");
                const auto& rest = app.getRestaurantById(restId);
                std::cout << "\n" << GOLD << rest.getName() << " Menu:\n" << RESET;
                for (const auto& m : rest.getMenu()) {
                    std::cout << "  " << m.getSummary() << "\n";
                }

                std::vector<std::pair<std::string, int>> basket;
                while (true) {
                    std::string itemId = readLine("Enter Menu Item ID (or 'done'): ");
                    if (itemId == "done" || itemId.empty()) break;
                    int qty = readInt("Quantity: ");
                    basket.emplace_back(itemId, qty);
                }
                if (basket.empty()) {
                    std::cout << MUTED << "Order cancelled (empty basket).\n" << RESET;
                    continue;
                }

                std::string coupon = readLine("Coupon code (leave blank for none): ");
                BillBreakdown preview = app.previewBill(restId, basket, coupon);
                std::cout << "\n" << GOLD << "--- Bill Preview ---\n" << RESET
                          << "Subtotal     : Rs " << std::fixed << std::setprecision(2) << preview.subtotal << "\n"
                          << "Discount     : -Rs " << preview.discount << "\n"
                          << "GST (5%)     : Rs " << preview.gstAmount << "\n"
                          << "Delivery Fee : Rs " << preview.deliveryFee << "\n"
                          << "Platform Fee : Rs " << preview.platformFee << "\n"
                          << AMBER << "Grand Total  : Rs " << preview.grandTotal << RESET << "\n";

                std::cout << "\nPayment Method: 1. UPI  2. Card  3. Ember Wallet  4. Cash on Delivery\n";
                int payChoice = readInt("Choose payment: ");
                std::unique_ptr<PaymentMethod> payment;
                if (payChoice == 1) {
                    payment = std::make_unique<UpiPayment>(readLine("UPI ID (e.g., name@upi): "));
                } else if (payChoice == 2) {
                    payment = std::make_unique<CardPayment>(readLine("Card number (16 digits): "));
                } else if (payChoice == 3) {
                    payment = std::make_unique<WalletPayment>(app.getWalletBalanceRef());
                } else {
                    payment = std::make_unique<CodPayment>();
                }

                const auto& order = app.placeOrder(customer, address, restId, basket, coupon, *payment);
                std::cout << "\n" << GOLD << "Order Confirmed: " << order.getSummary() << RESET << "\n";
                InvoiceBuffer inv = order.generateInvoice();
                std::cout << inv.data() << "\n";
            } else if (choice == 5) {
                std::string orderId = readLine("Order ID to cancel: ");
                app.cancelOrder(orderId);
                std::cout << GOLD << "Order cancelled and eligible refund credited.\n" << RESET;
            } else if (choice == 6) {
                double amt = readDouble("Top-up amount (Rs, 0 to skip): ");
                if (amt > 0.0) {
                    app.topUpWallet(amt);
                    std::cout << GOLD << "Updated balance: Rs " << app.getWalletBalance() << RESET << "\n";
                }
            }
        } catch (const EmberException& ex) {
            std::cout << AMBER << ex.what() << RESET << "\n";
        }
    }
}

void handleDeliveryModule(FoodDeliverySystem& app) {
    while (true) {
        printHeader("DELIVERY TRACKING");
        std::cout << "1. Track Order by ID\n"
                  << "2. Advance Specific Order Stage\n"
                  << "3. Dispatch Next Queued Order (" << app.pendingDispatchCount() << " active)\n"
                  << "4. Print & Save Tax Invoice\n"
                  << "0. Back\n";
        int choice = readInt("Select: ");
        if (choice == 0) return;

        try {
            if (choice == 1) {
                std::string id = readLine("Order ID: ");
                const auto& o = app.getOrderById(id);
                std::cout << GOLD << o.getSummary() << RESET << "\n"
                          << "Courier : " << o.getCourierName() << " | ETA: " << o.getEtaMinutes() << " min\n"
                          << "Address : " << o.getDeliveryAddress() << "\n";
            } else if (choice == 2) {
                std::string id = readLine("Order ID: ");
                OrderStatus next = app.advanceDelivery(id);
                std::cout << GOLD << "Updated status: " << orderStatusToString(next) << RESET << "\n";
            } else if (choice == 3) {
                std::cout << GOLD << app.advanceNextQueuedDelivery() << RESET << "\n";
            } else if (choice == 4) {
                std::string id = readLine("Order ID: ");
                const auto& o = app.getOrderById(id);
                InvoiceBuffer doc = o.generateInvoice();
                std::cout << "\n" << doc.data() << "\n";
                std::string path = app.saveInvoiceToDisk(id);
                std::cout << MUTED << "Saved invoice to " << path << RESET << "\n";
            }
        } catch (const EmberException& ex) {
            std::cout << AMBER << ex.what() << RESET << "\n";
        }
    }
}

void handleReportsModule(FoodDeliverySystem& app) {
    while (true) {
        printHeader("SALES & REVENUE REPORTS");
        std::cout << "1. Sales Report Summary\n"
                  << "2. Order History\n"
                  << "3. Restaurant Revenue Leaderboard\n"
                  << "4. Export Sales Report CSV\n"
                  << "0. Back\n";
        int choice = readInt("Select: ");
        if (choice == 0) return;

        try {
            if (choice == 1) {
                SalesReport rep = app.generateSalesReport();
                std::cout << std::fixed << std::setprecision(2)
                          << "Total Orders     : " << rep.totalOrders << "\n"
                          << "Delivered        : " << rep.completedOrders << "\n"
                          << "Active           : " << rep.activeOrders << "\n"
                          << "Cancelled        : " << rep.cancelledOrders << "\n"
                          << "Gross Sales      : Rs " << rep.grossSales << "\n"
                          << "Total Discounts  : Rs " << rep.totalDiscounts << "\n"
                          << "GST Collected    : Rs " << rep.totalGst << "\n"
                          << GOLD << "Net Revenue      : Rs " << rep.netRevenue << RESET << "\n"
                          << "Avg Order Value  : Rs " << rep.averageOrderValue << "\n";
            } else if (choice == 2) {
                if (app.getOrders().empty()) {
                    std::cout << MUTED << "No orders recorded yet.\n" << RESET;
                } else {
                    for (const auto& o : app.getOrders()) {
                        std::cout << "  " << o.getSummary() << " (" << o.getTimestamp() << ")\n";
                    }
                }
            } else if (choice == 3) {
                auto rows = app.generateRestaurantRevenueReport();
                std::cout << std::left << std::setw(24) << "Restaurant"
                          << std::right << std::setw(8) << "Orders"
                          << std::setw(14) << "Revenue (Rs)"
                          << std::setw(10) << "Share\n"
                          << "--------------------------------------------------------\n";
                for (const auto& row : rows) {
                    std::cout << std::left << std::setw(24) << row.restaurantName
                              << std::right << std::setw(8) << row.orderCount
                              << std::setw(14) << std::fixed << std::setprecision(2) << row.totalRevenue
                              << std::setw(8) << row.revenueSharePercent << "%\n";
                }
            } else if (choice == 4) {
                std::string path = app.exportSalesReport();
                std::cout << GOLD << "Exported report to " << path << RESET << "\n";
            }
        } catch (const EmberException& ex) {
            std::cout << AMBER << ex.what() << RESET << "\n";
        }
    }
}

} // namespace

int main() {
    try {
        FoodDeliverySystem app("data", true);
        std::cout << AMBER << "\n  E M B E R" << GOLD << "  |  Culinary Delivery Engine\n" << RESET;

        while (true) {
            printHeader("MAIN MENU");
            std::cout << "1. Discover & Place Order\n"
                      << "2. Delivery Tracking & Invoices\n"
                      << "3. Restaurant Studio\n"
                      << "4. Sales & Revenue Reports\n"
                      << "0. Save & Exit\n";
            int choice = readInt("Select: ");
            if (choice == 0) {
                app.saveAll();
                std::cout << GOLD << "All records persisted. Goodbye.\n" << RESET;
                break;
            }
            switch (choice) {
                case 1: handleCustomerModule(app); break;
                case 2: handleDeliveryModule(app); break;
                case 3: handleRestaurantModule(app); break;
                case 4: handleReportsModule(app); break;
                default: std::cout << AMBER << "Invalid option.\n" << RESET; break;
            }
        }
    } catch (const std::exception& ex) {
        std::cerr << "Fatal error: " << ex.what() << "\n";
        return 1;
    }
    return 0;
}
