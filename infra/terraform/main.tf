resource "kubernetes_namespace_v1" "rocketbench" {
  metadata {
    name = var.namespace
    labels = {
      app         = "rocketbench"
      environment = "course-demo"
    }
  }
}

resource "kubernetes_config_map_v1" "app" {
  metadata {
    name      = "rocketbench-config"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
  }
  data = {
    APP_ENV       = "course-demo"
    MODEL_VERSION = "normalized-heuristic-v1"
  }
}

resource "kubernetes_secret_v1" "postgres" {
  metadata {
    name      = "rocketbench-postgres"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
  }
  type = "Opaque"
  data = {
    POSTGRES_PASSWORD = var.postgres_password
  }
}

resource "kubernetes_service_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
    labels    = { app = "postgres" }
  }
  spec {
    selector = { app = "postgres" }
    port {
      name        = "postgres"
      port        = 5432
      target_port = 5432
    }
    type = "ClusterIP"
  }
}

resource "kubernetes_persistent_volume_claim_v1" "postgres" {
  metadata {
    name      = "postgres-data"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
  }
  # kind uses WaitForFirstConsumer; the StatefulSet pod must exist before the claim can bind.
  wait_until_bound = false
  spec {
    access_modes       = ["ReadWriteOnce"]
    storage_class_name = "standard"
    resources {
      requests = { storage = "1Gi" }
    }
  }
}

resource "kubernetes_stateful_set_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
    labels    = { app = "postgres" }
  }
  spec {
    service_name          = kubernetes_service_v1.postgres.metadata[0].name
    replicas              = 1
    pod_management_policy = "OrderedReady"
    selector { match_labels = { app = "postgres" } }
    template {
      metadata { labels = { app = "postgres" } }
      spec {
        container {
          name  = "postgres"
          image = "postgres:16-alpine"
          port {
            name           = "postgres"
            container_port = 5432
          }
          env {
            name  = "POSTGRES_DB"
            value = "rocketbench"
          }
          env {
            name  = "POSTGRES_USER"
            value = "rocketbench"
          }
          env {
            name = "POSTGRES_PASSWORD"
            value_from {
              secret_key_ref {
                name = kubernetes_secret_v1.postgres.metadata[0].name
                key  = "POSTGRES_PASSWORD"
              }
            }
          }
          resources {
            requests = { cpu = "100m", memory = "128Mi" }
            limits   = { cpu = "500m", memory = "512Mi" }
          }
          liveness_probe {
            exec { command = ["pg_isready", "-U", "rocketbench", "-d", "rocketbench"] }
            initial_delay_seconds = 10
            period_seconds        = 10
            timeout_seconds       = 3
          }
          readiness_probe {
            exec { command = ["pg_isready", "-U", "rocketbench", "-d", "rocketbench"] }
            initial_delay_seconds = 5
            period_seconds        = 5
            timeout_seconds       = 3
          }
          volume_mount {
            name       = "postgres-data"
            mount_path = "/var/lib/postgresql/data"
          }
        }
        volume {
          name = "postgres-data"
          persistent_volume_claim {
            claim_name = kubernetes_persistent_volume_claim_v1.postgres.metadata[0].name
          }
        }
      }
    }
  }
}

resource "kubernetes_deployment_v1" "app" {
  metadata {
    name      = "rocketbench"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
    labels    = { app = "rocketbench" }
  }
  spec {
    replicas               = 2
    revision_history_limit = 3
    selector { match_labels = { app = "rocketbench" } }
    strategy {
      type = "RollingUpdate"
      rolling_update {
        max_surge       = "1"
        max_unavailable = "0"
      }
    }
    template {
      metadata { labels = { app = "rocketbench" } }
      spec {
        affinity {
          pod_anti_affinity {
            preferred_during_scheduling_ignored_during_execution {
              weight = 100
              pod_affinity_term {
                label_selector { match_labels = { app = "rocketbench" } }
                topology_key = "kubernetes.io/hostname"
              }
            }
          }
        }
        container {
          name              = "rocketbench"
          image             = var.image
          image_pull_policy = "IfNotPresent"
          port {
            name           = "http"
            container_port = 8000
          }
          env_from {
            config_map_ref { name = kubernetes_config_map_v1.app.metadata[0].name }
          }
          env {
            name = "POSTGRES_PASSWORD"
            value_from {
              secret_key_ref {
                name = kubernetes_secret_v1.postgres.metadata[0].name
                key  = "POSTGRES_PASSWORD"
              }
            }
          }
          env {
            name  = "DATABASE_URL"
            value = "postgresql://rocketbench:$(POSTGRES_PASSWORD)@postgres:5432/rocketbench"
          }
          resources {
            requests = { cpu = "100m", memory = "128Mi" }
            limits   = { cpu = "500m", memory = "256Mi" }
          }
          liveness_probe {
            http_get {
              path = "/health/live"
              port = "http"
            }
            initial_delay_seconds = 10
            period_seconds        = 10
            timeout_seconds       = 3
          }
          readiness_probe {
            http_get {
              path = "/health/ready"
              port = "http"
            }
            initial_delay_seconds = 5
            period_seconds        = 5
            timeout_seconds       = 3
          }
        }
      }
    }
  }
  depends_on = [kubernetes_stateful_set_v1.postgres]
}

resource "kubernetes_service_v1" "app" {
  metadata {
    name      = "rocketbench"
    namespace = kubernetes_namespace_v1.rocketbench.metadata[0].name
    labels    = { app = "rocketbench" }
  }
  spec {
    selector = { app = "rocketbench" }
    port {
      name        = "http"
      port        = 80
      target_port = 8000
      node_port   = 30080
    }
    type = "NodePort"
  }
}

