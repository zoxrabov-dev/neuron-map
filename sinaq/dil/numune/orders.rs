//! Sifariş modulu
use crate::db::{Pool, find_order as lookup};
use std::collections::HashMap;
use serde::{Deserialize, Serialize};

mod pricing;

pub const MAX_ITEMS: usize = 50;

/// Bir sifariş
#[derive(Debug, Clone, Serialize)]
pub struct Order {
    pub id: u64,
    #[serde(rename = "total_price")]
    pub total: f64,
    items: Vec<Item>,
}

pub enum Status {
    New,
    Paid { at: u64 },
    Failed(String),
}

pub trait Store {
    fn save(&self, order: &Order) -> Result<(), Error>;
    fn kind(&self) -> &'static str { "store" }
}

pub struct Service<'a> {
    store: &'a dyn Store,
    pool: Pool,
}

impl<'a> Service<'a> {
    pub fn new(store: &'a dyn Store, pool: Pool) -> Self {
        Self { store, pool }
    }

    /// sifariş yaradır
    pub async fn create(&mut self, id: u64, items: Vec<Item>) -> Result<Order, Error> {
        let total = pricing::sum(&items);
        let order = Order { id, total, items };
        if order.items.len() > MAX_ITEMS {
            return Err(Error::TooMany("too many items".into()));
        }
        self.store.save(&order)?;
        let row = lookup(&self.pool, id).await?;
        let names: Vec<String> = order.items.iter().map(|it| it.name.clone()).collect();
        println!("saved {} {}", row.key, names.join(", "));
        match self.status(id) {
            Status::Paid { at } => log_paid(at),
            Status::Failed(msg) if msg.is_empty() => {}
            _ => {}
        }
        Ok(order)
    }

    fn status(&self, _id: u64) -> Status {
        Status::New
    }
}

impl Store for MemoryStore {
    fn save(&self, order: &Order) -> Result<(), Error> {
        let q = r#"INSERT INTO orders (id, total) VALUES (?, "x")"#;
        self.db.execute(q, order.id)
    }
}

pub fn routes() -> Router {
    Router::new().route("/orders/:id", get(show_order)).route("/health", get(|| async { "ok" }))
}

#[get("/legacy")]
fn legacy() -> &'static str {
    let c = 'x';
    "legacy text"
}
