using Acme.Shop.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<IOrderService, OrderService>();
var app = builder.Build();
var conn = builder.Configuration.GetConnectionString("Main");

app.MapGet("/health", () => "ok");
app.MapPost("/orders", async (OrderDto dto, IOrderService service) =>
{
    var saved = service.Create(dto, true);
    return Results.Ok(saved);
});
app.Run();
