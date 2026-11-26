# TaskFlow — Microservices Containerization & Orchestration

A four-service app for the Containerization & Orchestration assignment.

```
React (nginx)  ->  Node/Express API  ->  MongoDB   (tasks)
  frontend            api                 mongo
                        |
                        +------------->  Redis     (cached view counter)
                                          redis
```

## Requirements
- Docker + Docker Compose
- (for Part 2) Minikube + kubectl

## Part 1 — Run locally with Docker Compose
```bash
docker compose up --build        # build images and start all 4 services
# open http://localhost:8080
docker compose ps                # see running services
docker compose logs -f api       # follow API logs
docker compose down              # stop (keeps data volumes)
docker compose down -v           # stop AND delete data volumes
```

## Part 2 — Deploy to Kubernetes (Minikube)
```bash
minikube start

# Build images INSIDE minikube's docker so the cluster can find them:
eval $(minikube docker-env)
docker build -t taskflow-api:1.0 ./api
docker build -t taskflow-frontend:1.0 ./frontend

kubectl apply -f k8s/            # create all resources
kubectl get pods -w              # watch them become Ready
minikube service frontend --url  # get the URL to open

# Scalability demo (grading grid):
kubectl scale deployment api --replicas=5
kubectl get pods -l app=api      # now 5 API pods

# Self-healing demo:
kubectl delete pod <an-api-pod>
kubectl get pods -w              # a replacement pod appears
```

## Structure
```
.
├── docker-compose.yml       # Part 1: local orchestration (4 services)
├── api/                     # Node/Express backend
│   ├── Dockerfile           # multi-stage
│   ├── server.js            # tasks (Mongo) + counter (Redis)
│   └── package.json
├── frontend/                # React + nginx
│   ├── Dockerfile           # multi-stage (Node build -> nginx serve)
│   ├── nginx.conf           # serves static + proxies /api
│   └── src/
└── k8s/                     # Part 2: Kubernetes manifests
    ├── 01-mongo.yaml        # PVC + Deployment + Service
    ├── 02-redis.yaml        # PVC + Deployment + Service
    ├── 03-api.yaml          # Deployment (2 replicas) + Service
    └── 04-frontend.yaml     # Deployment + NodePort Service
```
