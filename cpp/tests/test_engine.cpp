#include "FoodDeliverySystem.hpp"

#include <cassert>
#include <cmath>
#include <filesystem>
#include <iostream>

using namespace ember;

namespace {
bool approxEqual(double a, double b, double eps = 0.01) {
    return std::fabs(a - b) <= eps;
}
} // namespace

int main() {
    const std::string testDir = "/tmp/ember_cpp_test_data";
    std::filesystem::remove_all(testDir);

    // 1. Seed initialization & sorting
    FoodDeliverySystem sys(testDir, false);
    assert(sys.getRestaurants().size() == 5);
    auto sorted = sys.getRestaurantsSortedByRating();
    assert(sorted.front().getRating() >= sorted.back().getRating());

    // 2. Restaurant & Menu CRUD + Undo Stack
    const auto& addedRest = sys.addRestaurant("Copper Flame", "Smokehouse", "HSR Layout", 4.8, 25, 40.0);
    assert(addedRest.getId() == "R106");
    const auto& addedDish = sys.addMenuItem("R106", "Smoked Brisket Platter", "Mains", 750.0, false);
    std::string dishId = addedDish.getId();

    sys.updateItemPrice("R106", dishId, 820.0);
    assert(approxEqual(sys.getRestaurantById("R106").findMenuItem(dishId).getPrice(), 820.0));
    assert(sys.undoLastPriceUpdate());
    assert(approxEqual(sys.getRestaurantById("R106").findMenuItem(dishId).getPrice(), 750.0));

    // 3. Search & Binary Lookup
    auto matches = sys.searchDishes("brisket");
    assert(matches.size() == 1);
    assert(matches[0].second.getName() == "Smoked Brisket Platter");

    // 4. Polymorphic Coupons & GST Billing Math
    // 2 x 540 = 1080 subtotal; EMBER20 -> 20% = 216 discount; taxable = 864; 5% GST = 43.20;
    // delivery = 45; platform = 10; grandTotal = 864 + 43.20 + 45 + 10 = 962.20
    BillBreakdown bill = sys.previewBill("R101", {{"M101", 2}}, "EMBER20");
    assert(approxEqual(bill.subtotal, 1080.0));
    assert(approxEqual(bill.discount, 216.0));
    assert(approxEqual(bill.gstAmount, 43.20));
    assert(approxEqual(bill.deliveryFee, 45.0));
    assert(approxEqual(bill.grandTotal, 962.20));

    // Invalid coupon throws InvalidCouponException
    bool caughtCouponErr = false;
    try {
        sys.previewBill("R101", {{"M104", 1}}, "EMBER20"); // below min 500
    } catch (const InvalidCouponException&) {
        caughtCouponErr = true;
    }
    assert(caughtCouponErr);

    // 5. Place Order with Polymorphic Payment + Invoice Generation
    UpiPayment upi("arjun@upi");
    const auto& order1 = sys.placeOrder("Arjun", "14 Residency Road", "R101", {{"M101", 2}}, "EMBER20", upi);
    assert(order1.getStatus() == OrderStatus::Confirmed);
    std::string order1Id = order1.getId();
    std::string invPath = sys.saveInvoiceToDisk(order1Id);
    assert(std::filesystem::exists(invPath));

    // 6. Delivery Queue Progression
    assert(sys.advanceDelivery(order1Id) == OrderStatus::Preparing);
    assert(sys.advanceDelivery(order1Id) == OrderStatus::OutForDelivery);
    assert(sys.advanceDelivery(order1Id) == OrderStatus::Arriving);
    assert(sys.advanceDelivery(order1Id) == OrderStatus::Delivered);

    // Cannot cancel delivered order
    bool caughtCancelErr = false;
    try {
        sys.cancelOrder(order1Id);
    } catch (const OrderStateException&) {
        caughtCancelErr = true;
    }
    assert(caughtCancelErr);

    // 7. Order Placement with Card + Cancellation & Wallet Refund
    CardPayment card("4532 1190 8821 4409");
    double walletBefore = sys.getWalletBalance();
    const auto& order2 = sys.placeOrder("Meera", "88 Lavelle Road", "R103", {{"M301", 1}}, "FREEDEL", card);
    std::string order2Id = order2.getId();
    double refundExpected = order2.getBill().grandTotal;
    sys.cancelOrder(order2Id);
    assert(sys.getOrderById(order2Id).getStatus() == OrderStatus::Cancelled);
    assert(approxEqual(sys.getWalletBalance(), walletBefore + refundExpected));

    // 8. Sales & Restaurant Revenue Reports + CSV export
    SalesReport report = sys.generateSalesReport();
    assert(report.totalOrders == 2);
    assert(report.completedOrders == 1);
    assert(report.cancelledOrders == 1);
    assert(approxEqual(report.netRevenue, 962.20));

    auto revRows = sys.generateRestaurantRevenueReport();
    assert(!revRows.empty());
    assert(revRows.front().restaurantId == "R101");
    assert(approxEqual(revRows.front().revenueSharePercent, 100.0));

    std::string csvPath = sys.exportSalesReport();
    assert(std::filesystem::exists(csvPath));

    // 9. Binary File Persistence Roundtrip
    FoodDeliverySystem reloaded(testDir, true);
    assert(reloaded.getRestaurants().size() == 6);
    assert(reloaded.getOrders().size() == 2);
    assert(reloaded.getOrderById(order1Id).getStatus() == OrderStatus::Delivered);
    assert(reloaded.getOrderById(order2Id).getStatus() == OrderStatus::Cancelled);

    std::filesystem::remove_all(testDir);
    std::cout << "All 9 C++17 engine verification suites passed.\n";
    return 0;
}
