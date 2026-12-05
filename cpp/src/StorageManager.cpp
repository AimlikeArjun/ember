#include "StorageManager.hpp"
#include "Exceptions.hpp"

#include <cstdint>
#include <filesystem>
#include <fstream>

namespace fs = std::filesystem;

namespace ember {

StorageManager::StorageManager(std::string dataDir) : dataDir_(std::move(dataDir)) {
    ensureDirectories();
}

void StorageManager::ensureDirectories() const {
    std::error_code ec;
    fs::create_directories(fs::path(dataDir_), ec);
    fs::create_directories(fs::path(dataDir_) / "invoices", ec);
    fs::create_directories(fs::path(dataDir_) / "reports", ec);
    if (ec) {
        throw StorageException("Unable to prepare data directories: " + ec.message());
    }
}

void StorageManager::writeString(std::ostream& os, const std::string& str) {
    auto len = static_cast<std::uint32_t>(str.size());
    os.write(reinterpret_cast<const char*>(&len), sizeof(len));
    if (len > 0) {
        os.write(str.data(), static_cast<std::streamsize>(len));
    }
}

std::string StorageManager::readString(std::istream& is) {
    std::uint32_t len = 0;
    is.read(reinterpret_cast<char*>(&len), sizeof(len));
    if (!is) throw StorageException("Unexpected end of binary file while reading string length.");
    std::string out(len, '\0');
    if (len > 0) {
        is.read(&out[0], static_cast<std::streamsize>(len));
        if (!is) throw StorageException("Unexpected end of binary file while reading string payload.");
    }
    return out;
}

void StorageManager::saveRestaurantsBinary(const std::vector<Restaurant>& restaurants) const {
    ensureDirectories();
    fs::path path = fs::path(dataDir_) / "restaurants.dat";
    std::ofstream os(path, std::ios::binary | std::ios::trunc);
    if (!os) throw StorageException("Failed to open " + path.string() + " for writing.");

    const std::uint32_t magic = 0x454D4252; // "EMBR"
    auto count = static_cast<std::uint32_t>(restaurants.size());
    os.write(reinterpret_cast<const char*>(&magic), sizeof(magic));
    os.write(reinterpret_cast<const char*>(&count), sizeof(count));

    for (const auto& r : restaurants) {
        writeString(os, r.getId());
        writeString(os, r.getName());
        writeString(os, r.getCuisine());
        writeString(os, r.getArea());
        double rating = r.getRating();
        int eta = r.getEtaMinutes();
        double fee = r.getDeliveryFee();
        os.write(reinterpret_cast<const char*>(&rating), sizeof(rating));
        os.write(reinterpret_cast<const char*>(&eta), sizeof(eta));
        os.write(reinterpret_cast<const char*>(&fee), sizeof(fee));

        auto menuCount = static_cast<std::uint32_t>(r.getMenu().size());
        os.write(reinterpret_cast<const char*>(&menuCount), sizeof(menuCount));
        for (const auto& item : r.getMenu()) {
            writeString(os, item.getId());
            writeString(os, item.getName());
            writeString(os, item.getCategory());
            double price = item.getPrice();
            std::uint8_t veg = item.isVegetarian() ? 1 : 0;
            std::uint8_t avail = item.isAvailable() ? 1 : 0;
            os.write(reinterpret_cast<const char*>(&price), sizeof(price));
            os.write(reinterpret_cast<const char*>(&veg), sizeof(veg));
            os.write(reinterpret_cast<const char*>(&avail), sizeof(avail));
        }
    }
}

std::vector<Restaurant> StorageManager::loadRestaurantsBinary() const {
    fs::path path = fs::path(dataDir_) / "restaurants.dat";
    std::vector<Restaurant> result;
    if (!fs::exists(path)) return result;

    std::ifstream is(path, std::ios::binary);
    if (!is) throw StorageException("Failed to open " + path.string() + " for reading.");

    std::uint32_t magic = 0;
    std::uint32_t count = 0;
    is.read(reinterpret_cast<char*>(&magic), sizeof(magic));
    is.read(reinterpret_cast<char*>(&count), sizeof(count));
    if (!is || magic != 0x454D4252) {
        throw StorageException("Corrupted restaurant binary archive.");
    }

    result.reserve(count);
    for (std::uint32_t i = 0; i < count; ++i) {
        std::string id = readString(is);
        std::string name = readString(is);
        std::string cuisine = readString(is);
        std::string area = readString(is);
        double rating = 0.0;
        int eta = 0;
        double fee = 0.0;
        is.read(reinterpret_cast<char*>(&rating), sizeof(rating));
        is.read(reinterpret_cast<char*>(&eta), sizeof(eta));
        is.read(reinterpret_cast<char*>(&fee), sizeof(fee));

        Restaurant rest(id, name, cuisine, area, rating, eta, fee);

        std::uint32_t menuCount = 0;
        is.read(reinterpret_cast<char*>(&menuCount), sizeof(menuCount));
        for (std::uint32_t j = 0; j < menuCount; ++j) {
            std::string itemId = readString(is);
            std::string itemName = readString(is);
            std::string cat = readString(is);
            double price = 0.0;
            std::uint8_t veg = 1;
            std::uint8_t avail = 1;
            is.read(reinterpret_cast<char*>(&price), sizeof(price));
            is.read(reinterpret_cast<char*>(&veg), sizeof(veg));
            is.read(reinterpret_cast<char*>(&avail), sizeof(avail));
            rest.addMenuItem(MenuItem(itemId, itemName, cat, price, veg != 0, avail != 0));
        }
        result.push_back(std::move(rest));
    }
    return result;
}

void StorageManager::saveOrdersBinary(const std::vector<Order>& orders) const {
    ensureDirectories();
    fs::path path = fs::path(dataDir_) / "orders.dat";
    std::ofstream os(path, std::ios::binary | std::ios::trunc);
    if (!os) throw StorageException("Failed to open " + path.string() + " for writing.");

    const std::uint32_t magic = 0x454D424F; // "EMBO"
    auto count = static_cast<std::uint32_t>(orders.size());
    os.write(reinterpret_cast<const char*>(&magic), sizeof(magic));
    os.write(reinterpret_cast<const char*>(&count), sizeof(count));

    for (const auto& o : orders) {
        writeString(os, o.getId());
        writeString(os, o.getCustomerName());
        writeString(os, o.getDeliveryAddress());
        writeString(os, o.getRestaurantId());
        writeString(os, o.getRestaurantName());
        writeString(os, o.getPaymentMethod());
        writeString(os, o.getTransactionId());
        writeString(os, o.getTimestamp());
        writeString(os, o.getCourierName());

        int eta = o.getEtaMinutes();
        int statusVal = static_cast<int>(o.getStatus());
        os.write(reinterpret_cast<const char*>(&eta), sizeof(eta));
        os.write(reinterpret_cast<const char*>(&statusVal), sizeof(statusVal));

        const auto& b = o.getBill();
        os.write(reinterpret_cast<const char*>(&b.subtotal), sizeof(b.subtotal));
        os.write(reinterpret_cast<const char*>(&b.discount), sizeof(b.discount));
        os.write(reinterpret_cast<const char*>(&b.gstRate), sizeof(b.gstRate));
        os.write(reinterpret_cast<const char*>(&b.gstAmount), sizeof(b.gstAmount));
        os.write(reinterpret_cast<const char*>(&b.deliveryFee), sizeof(b.deliveryFee));
        os.write(reinterpret_cast<const char*>(&b.platformFee), sizeof(b.platformFee));
        os.write(reinterpret_cast<const char*>(&b.grandTotal), sizeof(b.grandTotal));
        writeString(os, b.couponCode);

        auto itemCount = static_cast<std::uint32_t>(o.getItems().size());
        os.write(reinterpret_cast<const char*>(&itemCount), sizeof(itemCount));
        for (const auto& it : o.getItems()) {
            writeString(os, it.menuItemId);
            writeString(os, it.name);
            os.write(reinterpret_cast<const char*>(&it.unitPrice), sizeof(it.unitPrice));
            os.write(reinterpret_cast<const char*>(&it.quantity), sizeof(it.quantity));
        }
    }
}

std::vector<Order> StorageManager::loadOrdersBinary() const {
    fs::path path = fs::path(dataDir_) / "orders.dat";
    std::vector<Order> result;
    if (!fs::exists(path)) return result;

    std::ifstream is(path, std::ios::binary);
    if (!is) throw StorageException("Failed to open " + path.string() + " for reading.");

    std::uint32_t magic = 0;
    std::uint32_t count = 0;
    is.read(reinterpret_cast<char*>(&magic), sizeof(magic));
    is.read(reinterpret_cast<char*>(&count), sizeof(count));
    if (!is || magic != 0x454D424F) {
        throw StorageException("Corrupted orders binary archive.");
    }

    result.reserve(count);
    for (std::uint32_t i = 0; i < count; ++i) {
        std::string id = readString(is);
        std::string customer = readString(is);
        std::string address = readString(is);
        std::string restId = readString(is);
        std::string restName = readString(is);
        std::string paymentMethod = readString(is);
        std::string txnId = readString(is);
        std::string timestamp = readString(is);
        std::string courier = readString(is);

        int eta = 0;
        int statusVal = 0;
        is.read(reinterpret_cast<char*>(&eta), sizeof(eta));
        is.read(reinterpret_cast<char*>(&statusVal), sizeof(statusVal));

        BillBreakdown bill;
        is.read(reinterpret_cast<char*>(&bill.subtotal), sizeof(bill.subtotal));
        is.read(reinterpret_cast<char*>(&bill.discount), sizeof(bill.discount));
        is.read(reinterpret_cast<char*>(&bill.gstRate), sizeof(bill.gstRate));
        is.read(reinterpret_cast<char*>(&bill.gstAmount), sizeof(bill.gstAmount));
        is.read(reinterpret_cast<char*>(&bill.deliveryFee), sizeof(bill.deliveryFee));
        is.read(reinterpret_cast<char*>(&bill.platformFee), sizeof(bill.platformFee));
        is.read(reinterpret_cast<char*>(&bill.grandTotal), sizeof(bill.grandTotal));
        bill.couponCode = readString(is);

        std::uint32_t itemCount = 0;
        is.read(reinterpret_cast<char*>(&itemCount), sizeof(itemCount));
        std::vector<OrderItem> items;
        items.reserve(itemCount);
        for (std::uint32_t j = 0; j < itemCount; ++j) {
            OrderItem item;
            item.menuItemId = readString(is);
            item.name = readString(is);
            is.read(reinterpret_cast<char*>(&item.unitPrice), sizeof(item.unitPrice));
            is.read(reinterpret_cast<char*>(&item.quantity), sizeof(item.quantity));
            items.push_back(std::move(item));
        }

        result.emplace_back(id, customer, address, restId, restName, std::move(items),
                            std::move(bill), paymentMethod, txnId, timestamp, courier,
                            eta, static_cast<OrderStatus>(statusVal));
    }
    return result;
}

void StorageManager::exportCatalogCsv(const std::vector<Restaurant>& restaurants) const {
    ensureDirectories();
    fs::path path = fs::path(dataDir_) / "catalog.csv";
    std::ofstream os(path, std::ios::trunc);
    if (!os) throw StorageException("Unable to write catalog CSV.");

    os << "RestaurantID,RestaurantName,Cuisine,ItemID,ItemName,Category,Price,Veg,Available\n";
    for (const auto& r : restaurants) {
        for (const auto& m : r.getMenu()) {
            os << r.getId() << "," << r.getName() << "," << r.getCuisine() << ","
               << m.serializeCsv() << "\n";
        }
    }
}

std::string StorageManager::writeInvoiceFile(const Order& order) const {
    ensureDirectories();
    fs::path path = fs::path(dataDir_) / "invoices" / ("INV-" + order.getId() + ".txt");
    std::ofstream os(path, std::ios::trunc);
    if (!os) throw StorageException("Unable to write invoice file " + path.string());

    InvoiceBuffer doc = order.generateInvoice();
    os.write(doc.data(), static_cast<std::streamsize>(doc.size()));
    return path.string();
}

std::string StorageManager::exportSalesReportCsv(const std::vector<Order>& orders) const {
    ensureDirectories();
    fs::path path = fs::path(dataDir_) / "reports" / "sales_report.csv";
    std::ofstream os(path, std::ios::trunc);
    if (!os) throw StorageException("Unable to write sales report CSV.");

    os << "OrderID,Timestamp,Customer,RestaurantID,Restaurant,Status,Subtotal,Discount,GST,GrandTotal,PaymentMethod\n";
    for (const auto& o : orders) {
        os << o.serializeCsv() << "\n";
    }
    return path.string();
}

} // namespace ember
