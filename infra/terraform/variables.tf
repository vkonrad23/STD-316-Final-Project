variable "kubeconfig_path" {
  description = "Path to the kubeconfig for the local kind cluster."
  type        = string
  default     = "~/.kube/config"
}

variable "namespace" {
  description = "Kubernetes namespace for RocketBench."
  type        = string
  default     = "rocketbench"
}

variable "image" {
  description = "Published RocketBench image, for example ghcr.io/owner/rocketbench:latest."
  type        = string
}

variable "postgres_password" {
  description = "Local demo database password; kept out of version control."
  type        = string
  sensitive   = true
}

