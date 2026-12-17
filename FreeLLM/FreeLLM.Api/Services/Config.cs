using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace FreeLLM.Api.Services;

/// <summary>
/// Configuration service for FreeLLM API
/// </summary>
public class Config
{
    private static Config? _instance;
    private readonly ILogger<Config> _logger;

    public string? FreeLlmPath { get; private set; }
    public string WorkDir { get; private set; } = Environment.CurrentDirectory;
    public string Host { get; private set; } = "127.0.0.1";
    public int Port { get; private set; } = 4000;

    public string DashboardUrl => $"http://{Host}:{Port}";
    public string HealthUrl => $"{DashboardUrl}/health";

    private Config(ILogger<Config> logger)
    {
        _logger = logger;
        LoadConfig();
    }

    public static Config GetConfig(ILogger<Config>? logger = null)
    {
        if (_instance == null)
        {
            _instance = new Config(logger ?? LoggerFactory.Create(builder =>
                builder.AddConsole()).CreateLogger<Config>());
        }
        return _instance;
    }

    private void LoadConfig()
    {
        try
        {
            FreeLlmPath = FindFreeLlm();

            var configPath = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                ".free-llm", "config.json");

            if (File.Exists(configPath))
            {
                using var doc = JsonDocument.Parse(File.ReadAllText(configPath));
                var root = doc.RootElement;

                if (root.TryGetProperty("host", out var hostEl) && hostEl.ValueKind == JsonValueKind.String)
                    Host = hostEl.GetString() ?? Host;

                if (root.TryGetProperty("port", out var portEl) && portEl.ValueKind == JsonValueKind.Number)
                    Port = portEl.GetInt32();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to load config, using defaults");
        }
    }

    private string? FindFreeLlm()
    {
        try
        {
            var psi = new ProcessStartInfo("where.exe", "free-llm")
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
            };
            using var p = Process.Start(psi)!;
            p.WaitForExit(3000);
            var line = p.StandardOutput.ReadLine()?.Trim();
            if (!string.IsNullOrEmpty(line) && File.Exists(line))
                return line;
        }
        catch { }

        const string fallback = @"C:\npm-global\free-llm.cmd";
        if (File.Exists(fallback))
            return fallback;

        return null;
    }
}