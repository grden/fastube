
> [!NOTE] Possible Theories Index
> 1. pacemaker-accumulator model
> 2. 정보량 이론
> 3. Weber's law(애매함)
> 4. benevolent deception
> 5. dual system theory
> 6. implicit intervention(이론은 아님)
> 7. windfall gain(serendipity)
> 8. mental accounting
> 9. SDT(애매함)

---
#### 고정 배속이 아닌 적응형 배속(adaptive playback) 의 필요성
1. 정보량 이론 - 특히 retrospective duration judgment 측면에서
	- {[ornstein1969on](https://archive.org/details/onexperienceofti00orns/page/n131/mode/2up)} **Ornstein's storage-size model**
		- 원본 논문은 유료라 읽을 수 없음. 대신, Ornstein의 주장을 실험을 통해 증명한 직후 논문 {[[block1974memory.pdf]]}을 통해 storage-size model이 무엇인지 확인 가능. `논문의 표현 그대로 가져옴.`
		- Storage-size model은 회상적(retrospective) 시간 판단, 즉 어떤 일이 끝난 뒤에 '그 시간이 얼마나 길었는가?'를 판단할 때, 그 시간 동안 기억에 저장되고 유지된 사건들의 양을 바탕으로 판단한다. 따라서 기억에 저장되고 유지된 사건이 많을수록(storage size가 클 수록), 그 시간 구간은 더 길게 느껴진다.
		- 즉, 시간은 단순히 '흐른 양'이 아니라, 나중에 기억 속에서 재구성되는 경험이다.
		- Storage size를 증가시키는 요인은 두 가지
			1. 저장되고 인출되는 사건의 수가 많을수록 커진다.
			2. 사건의 부호화 복잡성이 높을수록 커진다.
	- {[[reed1978remembered.pdf]]} **contextual change model**
		- {[[block1997prospective.pdf]]} 실제 시간이 길어질수록 remembered duration이 실제 시간만큼 비례해서 늘지 않는 현상(duration length 효과)은 storage size model로 설명하지 못함. 즉, 왜 시간이 길어질수록 단위 시간당 저장되는 정보량이 감소하는지 설명하지는 않음.
		- Contextual change model은 즉 어떤 일이 끝난 뒤에 '그 시간이 얼마나 길었는가?'를 판단할 때, 그 시간 동안 인지적 맥락(cognitive context)이 얼마나 많이 변했는지에 대한 기억으로 판단한다. 인지적 맥락이 많이 변했을수록 그 시간 구간은 더 길게 느껴진다.
		- 따라서 {[[block1997prospective.pdf]]}는 duration length 효과를 설명할 때, storage-size model보다 context change model이 더 적합하다고 함. 사람이 같은 종류의 활동을 계속하면 초반에는 새롭고 변화가 많지만, 시간이 지날수록 단위 시간당 새로운 contextual change가 줄어들어 느껴지는 시간은 그만큼 늘지 않을 수 있으므로.
	- {[[huskey2020limited.pdf]]} **Limited Capacity Model of Motivated Mediated Message Processing (LC4MP)**
		- 인간의 정보 처리 시스템은 capacity limited이며, 미디어 메시지는 그 형식적/내용적 특성에 따라 사용자의 제한된 정보처리 시스템에 서로 다른 cognitive load를 줄 수 있다.

> [!NOTE] 정리
> 우리 시스템은 정보가 많은 구간/맥락 변화가 잦은 구간은 느리게 하고, 그 반대는 빠르게 함. 그렇게 해서 배속이 되더라도 동일한 시간이라고 인지하도록 함. - 이걸 storage size, change model으로 근거
> 
> 근데 그걸 왜? 라는 질문에 대해선 limited capacity model(+cognitive load)로 당위성을 대답.
> 
> 사람의 인지 자원은 한정적이다. 영상은 미디어 메시지의 한 종류로, 형식적/내용적 특성(이걸 TI/조음속도와 같이 영상의 특성과 연관지을 수 있을듯)에 따라 사람에게 주는 인지 부하(cognitive load)가 다르다.
> 고정 배속은 이런 메시지 특성의 차이를 무시하고 같은 속도로 배속하여 시간을 단축한다. 따라서 적응형 배속을 통해 구간별 메시지 특성에 따라 배속 강도를 조절할 필요가 있다.

---
#### [수동이 아닌 자동 조절, 사용자가 인지 못하도록 하는 것]의 필요성
1. **dual system theory(& implicit intervention)**
	- ![[DST-figma.png]]
	- [{lyngs20199self}] system 2의 한계
		- 느리고, 의식적이며, capacity-limited
		- 또한 목표가 working memory에 유지되지 않으면 self-control이 실패할 수 있고, 지속적 exertion은 fatigue 영향을 받음
		- 인지 자원 필요 - SNS, 비디오 시청과 같이 인지 자원을 약화하는 상황에선 작동하지 않음(비디오 시청은 낮은 인지를 요구 → 인지 정도가 낮으니 계속해서 주의 집중이 됨 → 인지 자원이 계속 거기에 뺏겨서 system 2가 발동이 안됨)

> [!NOTE] 정리
> - 기존의 명시적 개입 방식은 사용자의 지속적인 system 2 개입을 요구하므로 자기조절 부담(self-regulation burden: 사용자가 자신의 목표를 유지하기 위해 반복적으로 주의를 환기하고, 현재 행동을 점검하며, 충동이나 습관적 반응을 억제해야 하는 데서 발생하는 인지적/동기적 부담)이 크다. fastube는 사용자가 매번 속도 조절을 의식적으로 수행하지 않아도 되도록 재생속도 조절을 자동화함으로써 이 부담을 완화함.
> 
> - 피그마의 내용:
> 	- 즉각적인, 실시간 효과를 보려면 결국 사용 중 개입이 필요하나, 팝업이나 차단처럼 명시적인 방식은 UX 손상이 크다. 따라서 사용자가 거의 눈치채지 못하는 수준에서 배속을 조절해 시간을 절약하는 방식이 이를 해결할 수 있다(+ 사후에 절약된 시간을 인지시키면, 나중에 system 2를 보조적으로 활성 가능).

> [!NOTE] 결론
> - 영상 시청 중 시간 절약을 사용자가 직접 달성하기 위해선, 사용자가 콘텐츠를 보며 동시에 주의를 환기하고, 현재 행동을 점검하고, 억제해야 하며(=self-regulation burden 발생) 이는 DST에서 system 2에 해당한다 {lyngs2019self}.
> - 그에 반면 영상 시청은 낮은 인지를 요구해, 사용자가 인지 자원이 그쪽에 뺐겨서(? - 근거 찾아보기...) 사용자가 매 순간 system 2 기반 조절을 행하기 어렵다. (혹은 온라인 비디오 시청은 습관적이고 몰입적인 사용 흐름 속에서 이루어지는 경우가 많기 때문에..)
> - 이에 따라 기존의 명시적인 방식들은 팝업, 차단 등을 이용해 system 2를 강제적으로 유발하나, 이는 시청 흐름을 방해하고, 자율성을 해친다 {choi2024foodcensor}.
> - 또 다른 방식인 사후 피드백은 사용량 시각화나 리마인더 등을 통해 사용자가 자신의 행동을 돌아보게 만들지만, 이미 시청이 끝난 뒤에 제공되기 때문에 효과가 약하기에 사용 중 개입이 필요하다.
> - 따라서 시간 절약을 사용자 의지와 수동 조작에만 맡기기보다, 시스템이 콘텐츠 특성에 따라 재생속도를 자동 조절함으로써 self-regulation burden을 줄일 필요가 있다.
> - 이때 fastube는 자동 조절은 사용자의 시청 행위를 차단하거나 별도 선택을 요구하지 않고, 기존 시청 흐름 안에서 시간을 절약해준다는 점에서 기존의 명시적 개입(explicit intervention)과 구별되는 implicit intervention이다. `이런 식으로 implicit intervention 언급 가능`

---
#### 절약 시간과 광고 간 연결의 근거
1. **mental accounting**
	- 원래 금융 쪽 개념으로, 같은 돈이라도 그 출처와 목적에 따라 다르게 인식한다는 이론
		- 돈을 자신만의 여러가지 심리적인 계좌에 따로따로 넣는다는 개념  
		- 내가 노력해서 직접 번 돈과, 우연히 번 돈을 다르게 대한다
		- 우연히 번 돈일수록 쾌락적으로 사용한다
	- 이 개념을 시간 인식 쪽으로 접목한 연구도 있음. 비슷하게, 횡재한 시간이면 그냥 쾌락적으로 쓴다.
2. **windfall gain(serendipity)**
		- Serendipity: 의도치 않은 상황에서, 예상치 못했지만 이득이 되는 발견 (c.f. Windfall Gain)  
		- 단순한 운과의 차이: 운은 그냥 일어나는 사건이지만, 세렌디피티는 그 사건이 개인의 능력(Personal ability)과 결합되어 benefit을 만들어낼 때 성립 {olshannikova2020from}  
		- serendipity 경험의 4단계 프로세스(mccay-peet & toms 모델)  
			- 트리거 (Trigger): 세렌디피티 경험을 시작하게 하는 환경적/상호작용적 단서 → "영상 속도가 좀 다른데?"라고 느끼거나(이건 안되긴 함), 시스템이 배속을 개입하는 순간이 트리거  
			- 연결 (Connection): 자신의 배경지식과 트리거를 연결해서 잠재적 가치를 파악하는 단계 → 영상 내용은 그대로 인지했지만, 속도가 빨라져서 시간을 아껴줬다고 인식하는 과정  
			- 팔로우업 (Follow-up): 가치를 실제로 얻기 위해 사용자가 취하는 행동으로, '의도치 않은 상황'을 '자신의 이득'으로 확정짓는 노력이 들어감 → 45초동안 의미 있는, 이득이 되는 행동을 함  
			- 가치 있는 결과 (Valuable Outcome): 최종적으로 얻은 이득 → 시간 절약, 자기 효능감, 만족감, 목표 달성 등
3. earned reward framing
4. perceived fairness

---
#### 그 외 언급할 만한 이론
1. pacemaker-accumulator model(시간 지각이라는 측면에서)
2. benevolent deception