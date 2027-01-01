package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"net/mail"
	"os"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Card struct {
	Title string `bson:"title" json:"title"`
	Text  string `bson:"text" json:"text"`
}
type Profile struct {
	Name string `bson:"name" json:"name"`
	Headline string `bson:"headline" json:"headline"`
	Statement string `bson:"statement" json:"statement"`
	Story string `bson:"story" json:"story"`
	Photo string `bson:"photo" json:"photo"`
	Email string `bson:"email" json:"email"`
	Location string `bson:"location" json:"location"`
	Resume string `bson:"resume" json:"resume"`
	Socials map[string]string `bson:"socials" json:"socials"`
	Standout []Card `bson:"standout" json:"standout"`
	Qualities []Card `bson:"qualities" json:"qualities"`
	Skills map[string][]string `bson:"skills" json:"skills"`
}
type Project struct {
	Slug     string   `bson:"slug" json:"slug"`
	Title    string   `bson:"title" json:"title"`
	Tag      string   `bson:"tag" json:"tag"`
	Summary  string   `bson:"summary" json:"summary"`
	Stack    []string `bson:"stack" json:"stack"`
	Sections []Card   `bson:"sections" json:"sections"`
	Order    int      `bson:"order" json:"order"`
}
type Milestone struct {
	Title string `bson:"title" json:"title"`
	Kind  string `bson:"kind" json:"kind"`
	Text  string `bson:"text" json:"text"`
	Order int    `bson:"order" json:"order"`
}
type Message struct {
	Name    string    `bson:"name" json:"name"`
	Email   string    `bson:"email" json:"email"`
	Message string    `bson:"message" json:"message"`
	Created time.Time `bson:"created" json:"-"`
}

var db *mongo.Database

func env(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

func seed(ctx context.Context) {
	raw, err := os.ReadFile("seed.json")
	if err != nil {
		log.Fatal(err)
	}
	var s struct {
		Profile  Profile
		Projects []Project
		Journey  []Milestone
	}
	if err := json.Unmarshal(raw, &s); err != nil {
		log.Fatal(err)
	}
	put := func(name string, docs []any) {
		n, err := db.Collection(name).CountDocuments(ctx, bson.M{})
		if err == nil && n == 0 {
			_, err = db.Collection(name).InsertMany(ctx, docs)
		}
		if err != nil {
			log.Fatal(err)
		}
	}
	var p, j []any
	for _, x := range s.Projects {
		p = append(p, x)
	}
	for _, x := range s.Journey {
		j = append(j, x)
	}
	put("profile", []any{s.Profile})
	put("projects", p)
	put("journey", j)
}

func reply(w http.ResponseWriter, v any, err error) {
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		code := 500
		if err == mongo.ErrNoDocuments {
			code = 404
		}
		w.WriteHeader(code)
		v = map[string]string{"error": "could not load"}
	}
	json.NewEncoder(w).Encode(v)
}

func list[T any](name string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		out := []T{}
		c, err := db.Collection(name).Find(r.Context(), bson.M{}, options.Find().SetSort(bson.M{"order": 1}))
		if err == nil {
			err = c.All(r.Context(), &out)
		}
		reply(w, out, err)
	}
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	client, err := mongo.Connect(ctx, options.Client().ApplyURI(env("MONGO_URI", "mongodb://localhost:27017")))
	if err != nil {
		log.Fatal(err)
	}
	db = client.Database("portfolio")
	seed(ctx)

	m := http.NewServeMux()
	m.HandleFunc("GET /api/profile", func(w http.ResponseWriter, r *http.Request) {
		var p Profile
		err := db.Collection("profile").FindOne(r.Context(), bson.M{}).Decode(&p)
		reply(w, p, err)
	})
	m.HandleFunc("GET /api/projects", list[Project]("projects"))
	m.HandleFunc("GET /api/journey", list[Milestone]("journey"))
	m.HandleFunc("POST /api/contact", func(w http.ResponseWriter, r *http.Request) {
		var x Message
		err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<10)).Decode(&x)
		_, mailErr := mail.ParseAddress(x.Email)
		if err != nil || mailErr != nil || strings.TrimSpace(x.Name) == "" || strings.TrimSpace(x.Message) == "" {
			http.Error(w, "invalid", http.StatusBadRequest)
			return
		}
		x.Created = time.Now()
		_, err = db.Collection("messages").InsertOne(r.Context(), x)
		reply(w, map[string]bool{"ok": true}, err)
	})
	srv := &http.Server{Addr: ":" + env("PORT", "8080"), Handler: m, ReadHeaderTimeout: 5 * time.Second}
	log.Fatal(srv.ListenAndServe())
}
