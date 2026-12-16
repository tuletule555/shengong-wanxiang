import type { ApiProvider } from '@/types/game';

export const API_PROVIDERS: ApiProvider[] = [
      { id: 'openai', name: 'OpenAI', badge: 'OA', color: '#10A37F', defaultUrl: 'https://api.openai.com/v1', models: ['gpt-4.1', 'gpt-4o', 'o3-mini'] },
      { id: 'anthropic', name: 'Anthropic', badge: 'CL', color: '#D97757', defaultUrl: 'https://api.anthropic.com/v1', models: ['claude-3-7-sonnet', 'claude-3-5-sonnet'] },
      { id: 'gemini', name: 'Gemini (Google AI Studio)', badge: 'GM', color: '#4285F4', defaultUrl: 'https://generativelanguage.googleapis.com/v1beta', models: ['gemini-2.5-pro', 'gemini-2.5-flash'] },
      { id: 'vertex', name: 'Vertex AI (Google Cloud)', badge: 'VX', color: '#1A73E8', defaultUrl: 'https://us-central1-aiplatform.googleapis.com/v1', models: ['gemini-2.5-pro', 'claude-3-7-sonnet'] },
      { id: 'deepseek', name: 'DeepSeek', badge: 'DS', color: '#3B82F6', defaultUrl: 'https://api.deepseek.com/v1', models: ['deepseek-chat', 'deepseek-reasoner'] },
      { id: 'openrouter', name: 'OpenRouter', badge: 'OR', color: '#6366F1', defaultUrl: 'https://openrouter.ai/api/v1', models: ['anthropic/claude-3.7-sonnet', 'deepseek/deepseek-r1'] },
      { id: 'grok', name: 'Grok (xAI)', badge: 'GK', color: '#1F2937', defaultUrl: 'https://api.x.ai/v1', models: ['grok-3', 'grok-3-mini'] },
      { id: 'zhipu', name: '智谱 AI', badge: 'ZP', color: '#2563EB', defaultUrl: 'https://open.bigmodel.cn/api/paas/v4', models: ['glm-4-plus', 'glm-4-flash'] },
      { id: 'minimax', name: 'MiniMax', badge: 'MM', color: '#EC4899', defaultUrl: 'https://api.minimax.chat/v1', models: ['MiniMax-Text-01', 'abab6.5s-chat'] },
      { id: 'azure', name: 'Azure OpenAI', badge: 'AZ', color: '#0284C7', needsUrl: true, defaultUrl: '', models: ['gpt-4o', 'gpt-4.1'] },
      { id: 'huggingface', name: 'Hugging Face', badge: 'HF', color: '#EAB308', defaultUrl: 'https://api-inference.huggingface.co/v1', models: ['Qwen/Qwen2.5-72B-Instruct'] },
      { id: 'nvidia', name: 'NVIDIA NIM', badge: 'NV', color: '#76B900', defaultUrl: 'https://integrate.api.nvidia.com/v1', models: ['meta/llama-3.3-70b-instruct'] },
      { id: 'ollama', name: 'Ollama (本地)', badge: 'OL', color: '#4B5563', needsUrl: true, defaultUrl: 'http://localhost:11434/v1', models: ['qwen2.5:14b', 'deepseek-r1:14b'] },
      { id: 'custom', name: '自定义 / 第三方中转', badge: '3P', color: '#7C3AED', needsUrl: true, needsProtocol: true, defaultUrl: '', models: ['gpt-4o', 'claude-3-7-sonnet', 'deepseek-chat', 'gemini-2.5-pro'] }
    ];
export const PROTOCOLS = [
      { id: 'auto', label: '自动检测' },
      { id: 'openai', label: 'OpenAI 兼容 (/chat/completions)' },
      { id: 'anthropic', label: 'Anthropic Messages' },
      { id: 'gemini', label: 'Gemini Native' }
    ];
