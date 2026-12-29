using System.Text.Json.Serialization;
using Acme.Shop.Services;
using Json = Newtonsoft.Json.JsonConvert;

namespace Acme.Shop.Web;

/// <summary>Sifariş ünvanları</summary>
[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase, IAuditable
{
    private readonly IOrderService _service;
    private const int MaxItems = 50;
    public string Region { get; set; } = "eu";
    public decimal Total => _service.Sum() * Rate;

    public OrdersController(IOrderService service, ILogger<OrdersController> logger) : base(logger)
    {
        _service = service;
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Order>> Get(int id, bool full = false)
    {
        var order = await _service.FindAsync(id);
        if (order is null) return NotFound($"Order {id} tapılmadı: {Region}");
        order.Status = OrderStatus.Seen;
        var dto = new OrderDto { Id = order.Id, Total = order.Total };
        foreach (var line in order.Lines)
        {
            line.Recalculate(MaxItems);
        }
        return Ok(dto);
    }

    [HttpPost("create")]
    public IActionResult Create([FromBody] OrderDto dto) => Ok(_service.Create(dto, notify: true));

    private static int Count(List<Order> orders)
    {
        int Local(Order o) => o.Lines.Count;
        return orders.Where(o => o.Total > 0).Sum(o => Local(o));
    }
}

public record OrderDto(int Id, [property: JsonPropertyName("total_price")] decimal Total);

public enum OrderStatus { New, Seen = 2, Paid }

public interface IOrderService
{
    Task<Order?> FindAsync(int id);
    Order Create(OrderDto dto, bool notify);
}
