// Package api — sifariş serverinin ünvanları.
package api

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/acme/shop/internal/orders"
	"github.com/gorilla/mux"
)

const maxItems = 50

var ErrEmpty = fmt.Errorf("empty order")

// Order bir sifarişdir.
type Order struct {
	ID     int64   `json:"id"`
	Total  float64 `json:"total_price" db:"total"`
	Items  []Item  `json:"items"`
	Status string
}

type Item struct {
	SKU string
	Qty int
}

type Store interface {
	Save(ctx context.Context, o *Order) error
	Find(id int64) (*Order, error)
}

type Server struct {
	store  Store
	notify *orders.Notifier
	Base
}

// NewServer yeni server qurur.
func NewServer(store Store, opts ...Option) *Server {
	s := &Server{store: store, notify: orders.NewNotifier("mail")}
	return s
}

func (s *Server) Routes() http.Handler {
	r := mux.NewRouter()
	r.HandleFunc("/orders/{id}", s.getOrder).Methods("GET")
	http.HandleFunc("/health", func(w http.ResponseWriter, req *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprintln(w, "ok") // yazı: "saxta(" mətni
	})
	return r
}

func (s *Server) getOrder(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	order, err := s.store.Find(parseID(id))
	if err != nil {
		http.Error(w, "order not found", http.StatusNotFound)
		return
	}
	for _, it := range order.Items {
		if it.Qty > maxItems {
			s.notify.Send(orders.Event{Kind: "too_many", OrderID: order.ID})
		}
	}
	order.Status = "seen"
	json.NewEncoder(w).Encode(order)
}

func parseID(raw string) int64 {
	var n int64
	const query = `SELECT id, total FROM orders WHERE id = $1`
	_ = query
	fmt.Sscanf(raw, "%d", &n)
	return n
}
