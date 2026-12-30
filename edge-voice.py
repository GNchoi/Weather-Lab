# edge-tts로 문장마다 mp3와 단어별 시작 시각을 만듭니다. make-weather-voice.mjs가 부릅니다. (인터넷 필요)
import asyncio, json, sys
import edge_tts

async def main():
    job = json.load(open(sys.argv[1], encoding="utf-8"))
    for item in job["items"]:
        words, audio = [], b""
        async for c in edge_tts.Communicate(item["text"], job["voice"], rate=job["rate"], boundary="WordBoundary").stream():
            if c["type"] == "audio":
                audio += c["data"]
            elif c["type"] == "WordBoundary":
                words.append({"text": c["text"], "start": c["offset"] / 1e7, "end": (c["offset"] + c["duration"]) / 1e7})
        open(item["out"] + ".mp3", "wb").write(audio)
        json.dump(words, open(item["out"] + ".json", "w", encoding="utf-8"), ensure_ascii=False)

asyncio.run(main())
