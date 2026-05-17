# Little Browser Child

子供がおもちゃで遊ぶ様子を眺める観察型ブラウザゲーム。  
Ollama（ローカルAI）が子供のセリフをしゃべり、プレイヤーとも会話できます。

---

## 必要なもの

- [Ollama](https://ollama.com/) がインストール済みであること
- ブラウザ（Chrome / Edge 推奨）

---

## セットアップ

### 1. モデルのダウンロード（初回のみ）

```powershell
ollama pull qwen2.5:7b
```

### 2. 環境変数を永続設定する（初回のみ）

PowerShellで一度だけ実行しておくと、以降は `ollama serve` だけでOKになります：

```powershell
[System.Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")
```

実行後、PowerShellを再起動してください。

> この設定は、ブラウザからOllamaへのアクセスを許可するためのものです。  
> 毎回 `$env:OLLAMA_ORIGINS="*"` を付けたい場合は省略可。

### 3. Ollama を起動する

```powershell
ollama serve
```

### 3. ゲームを開く

`index.html` をブラウザで直接開く、または簡易サーバー経由で開く：

```powershell
python -m http.server 8080
```
→ ブラウザで `http://localhost:8080` を開く

---

## 遊び方

1. 起動するとスタート画面が出るので、子供の名前をつける（空欄なら「ひなた」）
2. 子供が部屋の中を歩き回り、おもちゃで遊ぶ様子を眺める
3. 2〜3分ごとに自動でつぶやく（吹き出し＋チャットログに記録）
4. 右下のチャット欄から話しかけると返事をしてくれる

---

## トラブルシューティング

| 症状 | 対処 |
|------|------|
| 「Ollamaに接続できません」と出る | `$env:OLLAMA_ORIGINS="*"; ollama serve` で起動しているか確認 |
| ブラウザのコンソールにCORSエラー | 上記の `OLLAMA_ORIGINS` 設定で起動する |
| 返事が遅い | `qwen2.5:7b` はGPU（3060 12GB）があれば快適に動作します |
