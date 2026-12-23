#!/usr/bin/env ruby
# frozen_string_literal: true

require "yaml"

path = ARGV.fetch(0, ".github/TRTT-SPIDER-WEB-NODE.yml")
abort "FAIL: manifest not found: #{path}" unless File.file?(path)

begin
  data = YAML.safe_load(File.read(path, encoding: "UTF-8"), permitted_classes: [], permitted_symbols: [], aliases: false)
rescue Psych::Exception => e
  abort "FAIL: invalid YAML: #{e.message}"
end

def require_value(data, key, expected = nil)
  value = data[key]
  abort "FAIL: missing or invalid #{key}" if value.nil? || value == ""
  abort "FAIL: #{key} must equal #{expected.inspect}" if !expected.nil? && value != expected
  value
end

abort "FAIL: root must be a mapping" unless data.is_a?(Hash)
require_value(data, "schema_version", "1.0.0")
node_id = require_value(data, "node_id")
abort "FAIL: node_id must use OWNER/REPOSITORY form" unless node_id.match?(/\A[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\z/)
require_value(data, "owner")
require_value(data, "human_owner")
visibility = require_value(data, "visibility")
abort "FAIL: visibility must be public or private" unless %w[public private].include?(visibility)

spider = require_value(data, "spider_web")
abort "FAIL: spider_web must be a mapping" unless spider.is_a?(Hash)
require_value(spider, "role")
control_plane = require_value(spider, "control_plane")
abort "FAIL: control_plane must be HTTPS" unless control_plane.start_with?("https://")
abort "FAIL: fleet_registry_pr must be a positive integer" unless spider["fleet_registry_pr"].is_a?(Integer) && spider["fleet_registry_pr"].positive?
require_value(spider, "discovery_status")
require_value(spider, "node_manifest_status")
require_value(spider, "technical_edge_status")

contract = require_value(data, "operating_contract")
abort "FAIL: operating_contract must be a mapping" unless contract.is_a?(Hash)
%w[append_only deletion_zero owner_review_required no_credential_exchange no_runtime_activation preserve_repository_ownership_and_release_process].each do |key|
  abort "FAIL: operating_contract.#{key} must be true" unless contract[key] == true
end

validation = require_value(data, "validation")
abort "FAIL: validation must be a mapping" unless validation.is_a?(Hash)
require_value(validation, "metadata_source")
require_value(validation, "workflow_status")
require_value(validation, "integration_status")

puts "PASS: Spider Web node manifest is valid (#{node_id}); no network or credential access performed."
