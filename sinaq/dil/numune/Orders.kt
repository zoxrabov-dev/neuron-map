package com.acme.shop

import com.acme.shop.db.OrderDao
import io.ktor.server.routing.*
import com.acme.shop.util.toSlug as slug

const val MAX_ITEMS = 50
private val cache = OrderCache(MAX_ITEMS)

data class Order(val id: Long, val total: Double = 0.0, var status: Status = Status.NEW) : Entity(id), Auditable

enum class Status { NEW, PAID }

sealed interface Result

class OrderService(private val dao: OrderDao, name: String) : BaseService(name) {
    var count: Int = 0
        private set
    lateinit var mailer: Mailer
    val open: List<Order>
        get() = dao.findOpen().filter { it.status == Status.NEW }

    // sifarişi saxlayır
    suspend fun save(order: Order, notify: Boolean = true): Order {
        val saved = dao.insert(order.copy(status = Status.PAID))
        count++
        if (notify) {
            mailer.send("order_saved", "Sifariş ${order.id} saxlandı: ${slug(order.title)}")
        }
        order.items.forEach { item ->
            item.reserve()
        }
        return saved
    }

    fun totals() = dao.all().sumOf { o -> o.total }

    companion object {
        const val TOPIC = "orders"
        fun create(dao: OrderDao) = OrderService(dao, "main")
    }
}

fun Order.isLate(days: Int): Boolean = days > MAX_ITEMS

fun Route.orderRoutes(service: OrderService) {
    get("/orders/{id}") {
        val id = call.parameters["id"]!!.toLong()
        val q = """
            SELECT * FROM orders WHERE id = $id
        """
        call.respond(service.find(id))
    }
    post("/orders") {
        service.save(call.receive<Order>())
    }
}

object Registry {
    fun lookup(key: String) = when (key) {
        "a" -> cache.get(key)
        else -> null
    }
}
