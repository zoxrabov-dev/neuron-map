#include "widget.hpp"
#include "app/theme.hpp"

using namespace std;

namespace ui::detail {
constexpr double kPi = 3.14;
static int counter = 0;
}

struct Size { int w = 0, h = 0; };

class Widget final : public QObject, public Drawable {
    Q_OBJECT
public:
    explicit Widget(QWidget *parent = nullptr);
    ~Widget() override { delete painter_; }
    int width() const noexcept { return size_.w; }
    template <class F> void each(F&& fn) { for (auto& c : children_) fn(*c); }
    static Widget* create(const Size& size);
signals:
    void clicked(int x, int y);
private:
    Size size_;
    vector<unique_ptr<Widget>> children_;
    Painter* painter_ = nullptr;
};

Widget::Widget(QWidget *parent) : QObject(parent), size_{10, 20} {
    connect(this, &Widget::clicked, this, &Widget::onClicked);
    setObjectName("main-widget");
}

Widget* Widget::create(const Size& size) {
    auto* w = new Widget();
    w->size_ = size;
    Theme::instance().apply(w);
    if (auto it = registry.find("w"); it != registry.end()) {
        it->second.push_back(w);
    }
    return w;
}

void Widget::onClicked(int x, int y) {
    emit moved(x, y);
    qDebug() << "clicked" << x;
    ui::detail::counter++;
    draw(static_cast<double>(x) * ui::detail::kPi);
}
