output "namespace" {
  value = kubernetes_namespace_v1.rocketbench.metadata[0].name
}

output "service_name" {
  value = kubernetes_service_v1.app.metadata[0].name
}

output "local_access_url" {
  value = "http://localhost:8080"
}

