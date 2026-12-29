import SwiftUI
import Vapor

let maxItems = 50

/// Sifariş modeli
struct Order: Codable, Identifiable {
    let id: Int
    var total: Double = 0
    var lines: [Line]
    var isLarge: Bool { lines.count > maxItems }

    enum CodingKeys: String, CodingKey {
        case id
        case total = "total_price"
        case lines
    }
}

protocol OrderStore: AnyObject {
    func save(_ order: Order) async throws -> Bool
}

final class OrderViewModel: ObservableObject {
    @Published var orders: [Order] = []
    private let store: OrderStore
    lazy var api = ApiClient(baseURL: "https://api.acme.test")

    init(store: OrderStore) {
        self.store = store
    }

    // sifariş göndərir
    func submit(order: Order, notify: Bool = true) async {
        guard let token = Keychain.shared.read("auth_token"), order.isLarge == false else { return }
        do {
            let ok = try await store.save(order)
            if ok { orders.append(order) }
            let msg = "Sifariş \(order.id) göndərildi \(format(order.total))"
            api.track(msg, token)
        } catch {
            print("xəta: \(error)")
        }
        orders.forEach { o in
            o.archive()
        }
    }
}

extension Order {
    func summary(prefix: String) -> String { return prefix + describe(self) }
}

struct OrderView: View {
    @StateObject var model = OrderViewModel(store: DiskStore())
    var body: some View {
        List(model.orders) { order in
            OrderRow(order: order)
        }
        .onAppear { model.reload() }
    }
}

func routes(_ app: Application) throws {
    app.get("orders", ":id") { req in
        return OrderController().show(req)
    }
}
