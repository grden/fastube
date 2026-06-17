# baseURL

- https://uxc.eunnho.store:8001/

# 시간 저장

```python
class SaveDateWithDate(BaseModel):
    user_id: str
    saved_seconds: float
    date: str

@app.post("/saveWithDate")
def save_data_with_date(data: SaveDateWithDate):
    """
    참가자별 그 날짜의 시간 누적 및 가장 최근 block 후 몇 초 지났는지 저장
    @params data: {user_id: str, saved_seconds: 1.2, date: "년-월-일"}

    @return: is_block true/false 여부로 레이어 씌울지 결정
    """
    lock = get_lock(f"{data.user_id}_date.json")
    is_block = False

    BLOCK_THRESHOLD = 45

    with lock:
        db = get_user_db_with_date(data.user_id)
        record = db.get(doc_id=1)

        # 데이터베이스가 비어있으면 초기화
        if record is None:
            data_to_insert = {
                data.date: {
                    "user_id": data.user_id,
                    "saved_seconds": data.saved_seconds,
                },
                "time_since_last_block": data.saved_seconds # 초기 누적값
            }
            db.truncate()
            db.insert(data_to_insert)
            return {"status": "new_user_created", "user": data.user_id, "date": data.date, "is_block": False, "time_since_last_block": data.saved_seconds}

        # 기존 데이터 가져오기
        data_dict = record.copy()

        current_time_since_block = data_dict.get("time_since_last_block", 0.0)
        new_total_block_time = current_time_since_block + data.saved_seconds


        if new_total_block_time >= BLOCK_THRESHOLD:
            data_dict["time_since_last_block"] = 0.0
            is_block = True
        else:

            data_dict["time_since_last_block"] = new_total_block_time
            is_block = False

        # 날짜가 없으면 새로 생성 (초기값 0)
        if data.date not in data_dict:
            data_dict[data.date] = {
                "user_id": data.user_id,
                "saved_seconds": 0.0,
            }

        # saved_seconds 누적
        data_dict[data.date]["saved_seconds"] += data.saved_seconds

        # 업데이트
        db.update(data_dict, doc_ids=[1])

    return {
        "status": "updated",
        "user": data.user_id,
        "date": data.date,
        "is_block": is_block,
        "time_since_last_block": data_dict["time_since_last_block"]
    }

```

# Block 시간 저장

- 시간 저장 api 호출 후 is_block이 true이면 그 때 바로 해당 api 호출

```python
class BlockingData(BaseModel):
    user_id: str
    blocked_date: str
    video_url: str

@app.post("/block")
def block(data: BlockingData, request: Request):
    """
    @params data: {user_id: str, blocked_date: '년-월-일 시:분:초', video_url: str}
    """
    lock = get_lock(f"{data.user_id}_block.json.json")
    user_agent = request.headers.get("user-agent", "")

    client_type = ""
    if "Flutter" in user_agent:
        client_type = "Mobile"
    else:
        client_type = "Web"

    with lock:
        db = get_user_block_db(data.user_id)

        db.insert({
            "user_id": data.user_id,
            "blocked_date": data.blocked_date,
            "video_url": data.video_url,
            "client_type": client_type
            })
        status = "new_block_inserted"


    return {"status": status, "user": data.user_id, "type": client_type}
```

# 해당 유저의 가장 최근 Block 시간 가져오기

- 남은 시간 = 45 - (현재 시간 - 가장 최근 Block 시간), 음수가 되면 Block 시간이 끝난 것

```python
@app.get('/block/{user_id}')
def get_latest_block(user_id: str):
    db = get_user_block_db(user_id)

    user_records = db.all()

    if not user_records:
                return {"status": "error", "message": f"User ID '{user_id}' not found or no block exist."}


    most_recent_record = user_records[-1]
    latest_date = most_recent_record.get('blocked_date')

    return {
            "status": "success",
            "user_id": user_id,
            "latest_blocked_date": latest_date # '년-월-일 시:분:초'
    }

```

# 응답 저장

- [{'block시간': '-'}, {'block시간': '-'}] 구조인 DB에 대해 자동으로 answer을 가장 최근 block 시간이 있는 dict에 key를 추가하는 식으로 해서 answer 저장

```python
class AnswerData(BaseModel):
    user_id: str
    answer: str
    date: str

@app.post('/answer')
def save_answer(data: AnswerData):
    """
    @params: data: {user_id: str, answer: str, date:'년-월-일 시:분:초'}
    """
    lock = get_lock(f"{data.user_id}_block.json.json")

    with lock:
        db = get_user_block_db(data.user_id)
        table = db.table('_default')

        records = table.all()

        if not records:
            return {"status": "error", "msg": "No block history exists"}

        last_doc = records[-1]
        last_doc_id = last_doc.doc_id

        updated_record = {
            **last_doc,
            "answer": data.answer,
            "answer_date": data.date
        }

        # 업데이트
        table.update(updated_record, doc_ids=[last_doc_id])

    return {
        "status": "answer_saved",
        "updated_key": last_doc_id,
        "user": data.user_id
    }
```
