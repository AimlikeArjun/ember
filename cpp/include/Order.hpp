#pragma once

#include "Entity.hpp"
#include "Exceptions.hpp"

#include <cstring>
#include <iomanip>
#include <sstream>
#include <string>
#include <vector>

namespace ember {

enum class OrderStatus {
    Confirmed = 0,
    Preparing = 1,
    OutForDelivery = 2,
    Arriving = 3,
    Delivered = 4,
    Cancelled = 5
};

inline std::string orderStatusToString(OrderStatus status) {
    switch (status) {
        case OrderStatus::Confirmed:      return "Confirmed";
        case OrderStatus::Preparing:      return "Preparing";
        case OrderStatus::OutForDelivery: return "Out for Delivery";
        case OrderStatus::Arriving:       return "Arriving";
        case OrderStatus::Delivered:      return "Delivered";
        case OrderStatus::Cancelled:      return "Cancelled";
    }
    return "Unknown";
}

struct OrderItem {
    std::string menuItemId;
    std::string name;
    double unitPrice = 0.0;
    int quantity = 1;

    double lineTotal() const noexcept { return unitPrice * static_cast<double>(quantity); }
};

struct BillBreakdown {
    double subtotal = 0.0;
    double discount = 0.0;
    double gstRate = 0.05;
    double gstAmount = 0.0;
    double deliveryFee = 0.0;
    double platformFee = 10.0;
    double grandTotal = 0.0;
    std::string couponCode;
};

/**
 * RAII dynamic character buffer holding formatted printable tax invoices,
 * managing heap allocation cleanly via Rule-of-Five semantics.
 */
class InvoiceBuffer {
private:
    char* buffer_;
    std::size_t length_;

public:
    explicit InvoiceBuffer(const std::string& content)
        : buffer_(new char[content.size() + 1]), length_(content.size()) {
        std::memcpy(buffer_, content.c_str(), length_ + 1);
    }

    InvoiceBuffer(const InvoiceBuffer& other)
        : buffer_(new char[other.length_ + 1]), length_(other.length_) {
        std::memcpy(buffer_, other.buffer_, length_ + 1);
    }

    InvoiceBuffer& operator=(const InvoiceBuffer& other) {
        if (this != &other) {
            char* copy = new char[other.length_ + 1];
            std::memcpy(copy, other.buffer_, other.length_ + 1);
            delete[] buffer_;
            buffer_ = copy;
            length_ = other.length_;
        }
        return *this;
    }

    InvoiceBuffer(InvoiceBuffer&& other) noexcept
        : buffer_(other.buffer_), length_(other.length_) {
        other.buffer_ = nullptr;
        other.length_ = 0;
    }

    InvoiceBuffer& operator=(InvoiceBuffer&& other) noexcept {
        if (this != &other) {
            delete[] buffer_;
            buffer_ = other.buffer_;
            length_ = other.length_;
            other.buffer_ = nullptr;
            other.length_ = 0;
        }
        return *this;
    }

    ~InvoiceBuffer() {
        delete[] buffer_;
    }

    const char* data() const noexcept { return buffer_ ? buffer_ : ""; }
    std::size_t size() const noexcept { return length_; }
};

class Order : public Entity {
private:
    std::string customerName_;
    std::string deliveryAddress_;
    std::string restaurantId_;
    std::string restaurantName_;
    std::vector<OrderItem> items_;
    BillBreakdown bill_;
    OrderStatus status_;
    std::string paymentMethod_;
    std::string transactionId_;
    std::string timestamp_;
    std::string courierName_;
    int etaMinutes_;

public:
    Order(std::string id,
          std::string customerName,
          std::string deliveryAddress,
          std::string restaurantId,
          std::string restaurantName,
          std::vector<OrderItem> items,
          BillBreakdown bill,
          std::string paymentMethod,
          std::string transactionId,
          std::string timestamp,
          std::string courierName,
          int etaMinutes,
          OrderStatus status = OrderStatus::Confirmed)
        : Entity(std::move(id)),
          customerName_(std::move(customerName)),
          deliveryAddress_(std::move(deliveryAddress)),
          restaurantId_(std::move(restaurantId)),
          restaurantName_(std::move(restaurantName)),
          items_(std::move(items)),
          bill_(std::move(bill)),
          status_(status),
          paymentMethod_(std::move(paymentMethod)),
          transactionId_(std::move(transactionId)),
          timestamp_(std::move(timestamp)),
          courierName_(std::move(courierName)),
          etaMinutes_(etaMinutes) {
        if (items_.empty()) throw ValidationException("Order must contain at least one item.");
    }

    ~Order() override = default;

    const std::string& getCustomerName() const noexcept { return customerName_; }
    const std::string& getDeliveryAddress() const noexcept { return deliveryAddress_; }
    const std::string& getRestaurantId() const noexcept { return restaurantId_; }
    const std::string& getRestaurantName() const noexcept { return restaurantName_; }
    const std::vector<OrderItem>& getItems() const noexcept { return items_; }
    const BillBreakdown& getBill() const noexcept { return bill_; }
    OrderStatus getStatus() const noexcept { return status_; }
    const std::string& getPaymentMethod() const noexcept { return paymentMethod_; }
    const std::string& getTransactionId() const noexcept { return transactionId_; }
    const std::string& getTimestamp() const noexcept { return timestamp_; }
    const std::string& getCourierName() const noexcept { return courierName_; }
    int getEtaMinutes() const noexcept { return etaMinutes_; }

    bool canCancel() const noexcept {
        return status_ == OrderStatus::Confirmed || status_ == OrderStatus::Preparing;
    }

    void advanceStatus() {
        if (status_ == OrderStatus::Delivered || status_ == OrderStatus::Cancelled) {
            throw OrderStateException("Order " + id_ + " is already finalized.");
        }
        status_ = static_cast<OrderStatus>(static_cast<int>(status_) + 1);
        if (etaMinutes_ > 5 && status_ != OrderStatus::Delivered) {
            etaMinutes_ -= 6;
        } else if (status_ == OrderStatus::Delivered) {
            etaMinutes_ = 0;
        }
    }

    void cancel() {
        if (!canCancel()) {
            throw OrderStateException("Order " + id_ + " cannot be cancelled in status " + orderStatusToString(status_));
        }
        status_ = OrderStatus::Cancelled;
        etaMinutes_ = 0;
    }

    InvoiceBuffer generateInvoice() const {
        std::ostringstream oss;
        oss << "==================================================\n"
            << "                 EMBER TAX INVOICE                \n"
            << "==================================================\n"
            << "Invoice No   : INV-" << id_ << "\n"
            << "Order ID     : " << id_ << "\n"
            << "Date & Time  : " << timestamp_ << "\n"
            << "Customer     : " << customerName_ << "\n"
            << "Address      : " << deliveryAddress_ << "\n"
            << "Kitchen      : " << restaurantName_ << "\n"
            << "Status       : " << orderStatusToString(status_) << "\n"
            << "Payment      : " << paymentMethod_ << " (" << transactionId_ << ")\n"
            << "--------------------------------------------------\n"
            << std::left << std::setw(28) << "Item" << std::right << std::setw(6) << "Qty"
            << std::setw(16) << "Amount (Rs)\n"
            << "--------------------------------------------------\n";
        for (const auto& item : items_) {
            oss << std::left << std::setw(28) << item.name.substr(0, 27)
                << std::right << std::setw(6) << item.quantity
                << std::setw(15) << std::fixed << std::setprecision(2) << item.lineTotal() << "\n";
        }
        oss << "--------------------------------------------------\n"
            << std::left << std::setw(34) << "Item Subtotal" << std::right << std::setw(15) << bill_.subtotal << "\n";
        if (bill_.discount > 0.0) {
            oss << std::left << std::setw(34) << ("Discount (" + bill_.couponCode + ")")
                << std::right << std::setw(15) << (-bill_.discount) << "\n";
        }
        oss << std::left << std::setw(34) << "GST (5%)" << std::right << std::setw(15) << bill_.gstAmount << "\n"
            << std::left << std::setw(34) << "Delivery Fee" << std::right << std::setw(15) << bill_.deliveryFee << "\n"
            << std::left << std::setw(34) << "Platform Fee" << std::right << std::setw(15) << bill_.platformFee << "\n"
            << "==================================================\n"
            << std::left << std::setw(34) << "GRAND TOTAL" << std::right << std::setw(15) << bill_.grandTotal << "\n"
            << "==================================================\n";
        return InvoiceBuffer(oss.str());
    }

    std::string getSummary() const override {
        std::ostringstream oss;
        oss << "[" << id_ << "] " << restaurantName_ << " | " << orderStatusToString(status_)
            << " | Rs " << std::fixed << std::setprecision(2) << bill_.grandTotal
            << " | " << paymentMethod_;
        return oss.str();
    }

    std::string serializeCsv() const override {
        std::ostringstream oss;
        oss << id_ << "," << timestamp_ << "," << customerName_ << ","
            << restaurantId_ << "," << restaurantName_ << ","
            << orderStatusToString(status_) << ","
            << std::fixed << std::setprecision(2)
            << bill_.subtotal << "," << bill_.discount << ","
            << bill_.gstAmount << "," << bill_.grandTotal << ","
            << paymentMethod_;
        return oss.str();
    }
};

} // namespace ember
