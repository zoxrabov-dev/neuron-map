package queue

import (
	"errors"
	"sync"
	"time"

	log "github.com/sirupsen/logrus"
)

type Priority int

const (
	Low Priority = iota
	Normal
	High
)

type Job[T any] struct {
	Name    string
	Payload T
	Retry   int
	handler func(T) error
}

type Queue struct {
	mu   sync.Mutex
	jobs map[string][]*Job[string]
	done chan struct{}
}

func New() *Queue {
	return &Queue{jobs: make(map[string][]*Job[string]), done: make(chan struct{})}
}

// Push növbəyə iş qoyur.
func (q *Queue) Push(name string, p Priority) (id string, err error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	if name == "" {
		return "", errors.New("empty name")
	}
	job := &Job[string]{Name: name, Retry: 3}
	q.jobs[name] = append(q.jobs[name], job)
	switch p {
	case High:
		go q.run(job)
	default:
		log.WithFields(log.Fields{"job": name}).Info("queued")
	}
	return makeID(name), nil
}

func (q *Queue) run(job *Job[string]) {
	defer func() {
		if r := recover(); r != nil {
			log.Error("job crashed", r)
		}
	}()
	for i := 0; i < job.Retry; i++ {
		if err := job.handler(job.Payload); err == nil {
			break
		}
		time.Sleep(backoff(i))
	}
	select {
	case <-q.done:
		return
	default:
	}
}

func backoff(n int) time.Duration { return time.Duration(n) * time.Second }

func TestPush(t *testing.T) {
	q := New()
	t.Run("push high", func(t *testing.T) {
		if _, err := q.Push("mail", High); err != nil {
			t.Fatal(err)
		}
	})
}
