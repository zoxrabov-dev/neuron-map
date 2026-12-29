#include "order.hpp"
#include <vector>

namespace shop {

template <typename T>
class Repo : public BaseRepo<T>, private Lock {
public:
    explicit Repo(Db& db) : db_(db), size_(0) {}
    virtual ~Repo() = default;
    std::shared_ptr<T> find(int id) const;
    void save(const T& value) override { db_.put(value.id, value); size_++; }
    bool operator==(const Repo& o) const { return size_ == o.size_; }
private:
    Db& db_;
    std::vector<T> cache_;
    int size_ = 0;
};

enum class Status { New, Paid };

OrderService::OrderService(Repo<Order>& repo) : repo_(repo) {}

// sifariş yaradır
Order OrderService::create(const std::string& name, int qty) {
    auto order = std::make_unique<Order>(name);
    Order draft(name);
    if (qty > kMaxItems) throw std::runtime_error("too many");
    repo_.save(*order);
    order->total = Money::round(qty * price(name));
    std::for_each(items_.begin(), items_.end(), [&](const Item& it) { it.reserve(); });
    auto q = R"(SELECT id FROM orders WHERE name = 'x')";
    db->query(q);
    return *order;
}

const int kMaxItems = 50;

}  // namespace shop

TEST(OrderService, CreatesOrder) {
    shop::OrderService s(repo);
    EXPECT_EQ(s.create("a", 1).qty, 1);
}
