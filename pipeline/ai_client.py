#!/usr/bin/env python3
"""
Genban AI Client — 共享 LLM 调用模块

支持 OpenAI / DeepSeek / 任何 OpenAI 兼容 API。
为所有 agent 提供统一的 LLM 调用接口。

Usage:
    from ai_client import llm

    result = llm.chat("你是线索评估专家", "评估这家公司: abc.com")
    data = llm.json("返回JSON格式", "评估并返回{grade, score, reason}")
"""

import json, os, sys, time
from typing import Optional

# ── Provider configurations ──
PROVIDERS = {
    "openai": {
        "base_url": "https://api.openai.com/v1",
        "default_model": "gpt-4o-mini",
        "env_key": "OPENAI_API_KEY",
    },
    "deepseek": {
        "base_url": "https://api.deepseek.com",
        "default_model": "deepseek-chat",
        "env_key": "DEEPSEEK_API_KEY",
    },
}

# Defaults — can be overridden by env vars or config.yaml
DEFAULT_PROVIDER = os.environ.get("GENBAN_AI_PROVIDER", "deepseek")
MAX_TOKENS = int(os.environ.get("GENBAN_AI_MAX_TOKENS", "1024"))
TEMPERATURE = float(os.environ.get("GENBAN_AI_TEMP", "0.3"))
MAX_RETRIES = 2


class AIClient:
    """Shared LLM client for the Genban pipeline."""

    def __init__(self):
        self._openai = None
        self._api_key = None
        self._base_url = None
        self._model = None
        self._call_count = 0
        self._provider = DEFAULT_PROVIDER

    @property
    def openai(self):
        if self._openai is None:
            self._init_client()
        return self._openai

    def _init_client(self):
        """Initialize the OpenAI-compatible client."""
        try:
            import openai
        except ImportError:
            raise RuntimeError("openai package not installed. Run: pip3 install openai")

        # Load config
        cfg = self._load_config()

        # Determine provider
        provider = cfg.get("ai_provider") or DEFAULT_PROVIDER
        provider_cfg = PROVIDERS.get(provider, PROVIDERS["openai"])
        self._provider = provider

        # Load API key
        api_key = self._load_api_key(provider_cfg["env_key"])
        if not api_key:
            raise RuntimeError(
                f"API key not found. Set {provider_cfg['env_key']} env var "
                f"or add 'api_key' to config.yaml under 'ai' section."
            )

        # Load model
        self._model = (
            cfg.get("ai_model")
            or os.environ.get("GENBAN_AI_MODEL")
            or provider_cfg["default_model"]
        )

        # Load base_url
        self._base_url = (
            cfg.get("ai_base_url")
            or os.environ.get("GENBAN_AI_BASE_URL")
            or provider_cfg["base_url"]
        )

        self._openai = openai
        self._api_key = api_key
        self._openai.api_key = api_key
        self._openai.base_url = self._base_url

    def _load_config(self) -> dict:
        """Load AI config from config.yaml."""
        try:
            config_path = os.path.join(
                os.path.dirname(os.path.abspath(__file__)), "config.yaml"
            )
            if os.path.exists(config_path):
                import yaml
                with open(config_path) as f:
                    cfg = yaml.safe_load(f)
                return cfg.get("ai", {})
        except Exception:
            pass
        return {}

    def _load_api_key(self, env_key: str) -> Optional[str]:
        """Load API key from env, config.yaml, or .env."""
        # 1. Environment variable (multiple possible names)
        for key_name in [env_key, "OPENAI_API_KEY", "DEEPSEEK_API_KEY", "GENBAN_AI_KEY"]:
            key = os.environ.get(key_name)
            if key:
                return key

        # 2. config.yaml → ai.api_key
        cfg = self._load_config()
        if cfg.get("api_key"):
            return cfg["api_key"]

        return None

    @property
    def provider(self) -> str:
        return self._provider

    @property
    def model(self) -> str:
        if self._model is None:
            self._init_client()
        return self._model

    def chat(
        self,
        system: str,
        user: str,
        model: Optional[str] = None,
        temperature: float = TEMPERATURE,
        max_tokens: int = MAX_TOKENS,
    ) -> str:
        """Send a chat completion request, return text response."""
        for attempt in range(MAX_RETRIES + 1):
            try:
                resp = self.openai.chat.completions.create(
                    model=model or self.model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                )
                self._call_count += 1
                return resp.choices[0].message.content.strip()
            except Exception as e:
                if attempt < MAX_RETRIES:
                    wait = (attempt + 1) * 3
                    print(f"    ⚠️ LLM retry {attempt+1}/{MAX_RETRIES} in {wait}s: {e}", file=sys.stderr)
                    time.sleep(wait)
                else:
                    raise RuntimeError(f"LLM call failed after {MAX_RETRIES} retries: {e}")

    def json(
        self,
        system: str,
        user: str,
        model: Optional[str] = None,
        temperature: float = 0.2,
        max_tokens: int = MAX_TOKENS,
    ) -> dict:
        """Send a chat request expecting structured JSON output."""
        system_full = (
            f"{system}\n\n"
            "You MUST respond with valid JSON only. No markdown, no code fences, "
            "no explanation outside the JSON object. Return a single JSON object."
        )
        for attempt in range(MAX_RETRIES + 1):
            try:
                resp = self.openai.chat.completions.create(
                    model=model or self.model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    messages=[
                        {"role": "system", "content": system_full},
                        {"role": "user", "content": user},
                    ],
                )
                self._call_count += 1
                text = resp.choices[0].message.content.strip()
                # Strip markdown fences if present (DeepSeek sometimes wraps in ```json)
                if text.startswith("```"):
                    text = text.split("\n", 1)[1] if "\n" in text else text[3:]
                    if text.endswith("```"):
                        text = text[:-3]
                return json.loads(text.strip())
            except json.JSONDecodeError as e:
                if attempt < MAX_RETRIES:
                    wait = (attempt + 1) * 2
                    print(f"    ⚠️ JSON parse retry {attempt+1}/{MAX_RETRIES} in {wait}s", file=sys.stderr)
                    time.sleep(wait)
                else:
                    raise RuntimeError(f"Failed to parse JSON after {MAX_RETRIES} retries: {e}")
            except Exception as e:
                if attempt < MAX_RETRIES:
                    wait = (attempt + 1) * 3
                    print(f"    ⚠️ LLM retry {attempt+1}/{MAX_RETRIES} in {wait}s: {e}", file=sys.stderr)
                    time.sleep(wait)
                else:
                    raise RuntimeError(f"LLM call failed after {MAX_RETRIES} retries: {e}")

    @property
    def call_count(self) -> int:
        return self._call_count

    def reset_count(self):
        self._call_count = 0

    def status(self) -> dict:
        """Return current client status for debugging."""
        provider = self._provider or DEFAULT_PROVIDER
        provider_cfg = PROVIDERS.get(provider, PROVIDERS["openai"])
        try:
            model = self._model or provider_cfg["default_model"]
        except:
            model = provider_cfg["default_model"]
        return {
            "provider": provider,
            "model": model,
            "base_url": self._base_url or provider_cfg.get("base_url", "unknown"),
            "has_key": bool(self._api_key),
            "calls": self._call_count,
        }
        """Return current client status for debugging."""
        try:
            return {
                "provider": self._provider or DEFAULT_PROVIDER,
                "model": self.model,
                "base_url": self._base_url or PROVIDERS.get(DEFAULT_PROVIDER, {}).get("base_url", "unknown"),
                "has_key": bool(self._api_key),
                "calls": self._call_count,
            }
        except Exception:
            return {"provider": DEFAULT_PROVIDER, "status": "not initialized"}


# Singleton instance
llm = AIClient()
