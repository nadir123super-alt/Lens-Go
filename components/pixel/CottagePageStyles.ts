import {COTTAGE as C} from './CottageTheme';

type Styles=Record<string,Record<string,unknown>>;
const paper={backgroundColor:C.surface,borderWidth:1,borderColor:C.outline,borderRadius:3};
const heading={fontSize:26,lineHeight:34,fontWeight:'700',color:C.ink};
const subtitle={fontSize:14,lineHeight:22,color:C.muted};
const back={width:44,height:44,alignItems:'center',justifyContent:'center'};
const field={...paper,minHeight:54,paddingHorizontal:14};
const common:Styles={
  container:{backgroundColor:C.background},scroll:{backgroundColor:C.background},header:{backgroundColor:C.background,borderBottomWidth:0,paddingHorizontal:20,paddingBottom:18},
  headerTitle:heading,pageTitle:heading,topTitle:heading,topBarTitle:heading,
  sectionTitle:{fontSize:18,lineHeight:26,fontWeight:'700',color:C.ink,letterSpacing:0},
  backBtn:back,backButton:back,headerBtn:back,
  inputWrapper:field,label:{fontSize:15,lineHeight:22,color:C.ink,marginBottom:8,fontWeight:'600'},
  input:{fontSize:17,lineHeight:24,color:C.ink,paddingVertical:12,minWidth:0},
  emptyTitle:{fontSize:22,lineHeight:30,fontWeight:'700',color:C.ink,marginTop:18,marginBottom:8},
  emptySub:{fontSize:16,lineHeight:26,color:C.muted,textAlign:'center',maxWidth:290},
  emptySubtitle:{fontSize:16,lineHeight:26,color:C.muted,textAlign:'center',maxWidth:290},
  divider:{height:1,backgroundColor:C.outline,opacity:.65},
  toastText:{fontSize:15,lineHeight:23},
};

const home:Styles={
  profileSection:{backgroundColor:'transparent',borderWidth:0,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:20,paddingVertical:10},
  avatarWrap:{marginBottom:0,minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'},userName:{fontSize:22,lineHeight:30,color:C.ink,textAlign:'left',fontWeight:'700',maxWidth:'100%'},
  userBio:{...subtitle,marginTop:2,textAlign:'left'},statsRow:{paddingHorizontal:20,marginTop:12,marginBottom:16,gap:10},
  card:{flex:1,minWidth:0,minHeight:94,backgroundColor:C.surface,paddingHorizontal:8,paddingVertical:8,borderRadius:3,borderWidth:1,borderColor:C.outline},
  iconBg:{width:24,height:24,backgroundColor:'transparent',borderRadius:0,marginBottom:2},
  value:{fontSize:22,lineHeight:30,fontWeight:'700',color:C.ink,maxWidth:'100%'},label:{fontSize:14,lineHeight:20,color:C.muted,marginTop:0,marginBottom:0},
  sectionBlock:{paddingHorizontal:20,marginBottom:18},sectionTitle:{fontSize:18,marginBottom:12,marginLeft:0,color:C.ink},
  menuCard:paper,item:{paddingHorizontal:16,paddingVertical:8,minHeight:56},
  iconWrap:{width:36,height:36,backgroundColor:'transparent',borderRadius:0},
  textGroup:{marginLeft:10,flex:1},title:{fontSize:17,lineHeight:24,color:C.ink,fontWeight:'600'},subtitle:{...subtitle,marginTop:3},
  divider:{marginLeft:60},unlockCard:{...paper,paddingBottom:28},unlockTopBar:{height:86},
};
const vocabulary:Styles={
  header:{paddingHorizontal:20,paddingBottom:18,backgroundColor:C.background,borderBottomWidth:0},headerTitle:heading,
  headerCount:{...subtitle,marginTop:4,marginBottom:16},clearBtn:{paddingHorizontal:12,paddingVertical:10,minHeight:44,backgroundColor:'transparent',borderWidth:0},
  clearBtnText:{fontSize:14,color:C.error},searchBar:{...field,height:52,flexDirection:'row',alignItems:'center',gap:10},
  searchIcon:{marginRight:0},searchInput:{fontSize:17,lineHeight:24,color:C.ink,paddingVertical:10,flex:1},
  listContent:{paddingHorizontal:20,paddingBottom:24,paddingTop:2},
  card:{...paper,marginBottom:8,overflow:'hidden'},cardTouchable:{paddingHorizontal:12,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:10,minHeight:66},
  cardLeft:{width:40,height:40,marginRight:0},cardThumb:{width:40,height:40,borderRadius:2},
  cardThumbIcon:{width:40,height:40,backgroundColor:C.leaf,borderRadius:2,alignItems:'center',justifyContent:'center'},
  cardCenter:{flex:1,minWidth:0},cardWordRow:{flexDirection:'column',alignItems:'flex-start',gap:2},
  cardWord:{fontSize:20,lineHeight:26,fontWeight:'700',color:C.ink,flex:0,maxWidth:'100%'},cardTrans:{fontSize:15,lineHeight:21,color:C.muted,flex:0,width:'100%'},
  cardMeta:{flexDirection:'row',gap:8,marginTop:3,alignItems:'center'},sourceDot:{backgroundColor:'transparent',borderRadius:0,paddingHorizontal:0,paddingVertical:0},
  sourceDotText:{fontSize:14,lineHeight:19,color:C.green},cardTime:{...subtitle,lineHeight:19},cardArrow:{marginLeft:0},
  emptyState:{flex:1,justifyContent:'center',alignItems:'center',padding:28,paddingBottom:65},emptyIconWrap:{backgroundColor:'transparent',width:80,height:80},
  deleteAction:{marginBottom:8},deleteBtn:{backgroundColor:C.error,minHeight:66,borderRadius:3},deleteBtnText:{color:C.white,fontSize:15},
};
const search:Styles={
  inputRow:{paddingHorizontal:20,paddingTop:6,paddingBottom:18},inputWrapper:{...field,height:54,marginRight:8},
  textInput:{fontSize:17,color:C.ink,paddingVertical:10},searchButton:{height:54,minWidth:68,paddingHorizontal:15,backgroundColor:C.blue,borderRadius:3,borderBottomWidth:3,borderBottomColor:C.blueEdge},
  searchButtonText:{fontSize:16,color:C.ink,fontWeight:'700'},
  contentContainer:{paddingHorizontal:20,paddingTop:4,paddingBottom:28},suggestionItem:{...paper,minHeight:82,padding:16,marginBottom:9},
  suggestionWord:{fontSize:22,lineHeight:29,color:C.ink,fontWeight:'700'},suggestionPhonetic:subtitle,suggestionTrans:{fontSize:16,lineHeight:24,color:C.muted,marginTop:5},
  resultContainer:{...paper,padding:20},sourceBadge:{backgroundColor:C.sky,paddingHorizontal:9,paddingVertical:4,alignSelf:'flex-start',borderRadius:2,marginBottom:14},sourceBadgeText:{fontSize:14,color:C.skyInk},
  wordLabel:{fontSize:30,lineHeight:39,color:C.ink,fontWeight:'700'},wordPhonetic:{...subtitle,marginTop:5},wordTranslation:{fontSize:18,lineHeight:29,color:C.ink,marginTop:13},
  speakButton:{width:46,height:46,backgroundColor:C.sky,borderWidth:0,borderRadius:3},
  section:{marginTop:20,paddingTop:17,borderTopWidth:1,borderTopColor:C.outline},sectionLabel:{fontSize:15,color:C.muted,fontWeight:'600',marginBottom:9},definitionText:{fontSize:17,lineHeight:28,color:C.ink},
  detailButton:{backgroundColor:C.blue,minHeight:52,marginTop:22,borderRadius:3},
  emptyState:{alignItems:'center',justifyContent:'center',paddingTop:78,paddingHorizontal:22},emptyIconWrap:{backgroundColor:'transparent',width:96,height:96,marginBottom:12},
  emptyText:{fontSize:23,lineHeight:32,color:C.ink,fontWeight:'600',textAlign:'center'},emptySubText:{...subtitle,fontSize:16,lineHeight:26,textAlign:'center',marginTop:8},
  errorState:{paddingTop:70,alignItems:'center',paddingHorizontal:26},errorText:{fontSize:21,lineHeight:30,color:C.error,marginTop:18},errorSubText:{fontSize:16,lineHeight:26,color:C.muted,textAlign:'center',marginTop:8},
};
const detail:Styles={
  topBar:{backgroundColor:C.background,borderBottomWidth:0,paddingHorizontal:16,paddingBottom:8},topBarTitle:{fontSize:16,lineHeight:23,color:C.muted,fontWeight:'600'},
  scrollContent:{paddingHorizontal:20,paddingBottom:24},coreSection:{...paper,padding:16,marginTop:5,marginBottom:12},
  translationSection:{marginTop:10,gap:6,marginBottom:0},translationRow:{marginBottom:4,gap:6},translationText:{fontSize:17,lineHeight:25,color:C.ink},
  definitionBox:{backgroundColor:C.cream,padding:12,borderRadius:2,marginTop:12,marginBottom:0,borderLeftWidth:3,borderLeftColor:C.wood},
  definitionLabel:{fontSize:14,lineHeight:20,color:C.muted,marginBottom:4},definitionText:{fontSize:15,lineHeight:23,color:C.ink},
  posBadge:{borderWidth:0,borderRadius:2,paddingHorizontal:6,paddingVertical:3},posBadgeText:{fontSize:14},
  fieldTag:{backgroundColor:C.sky,borderRadius:2,paddingHorizontal:8,paddingVertical:4},fieldTagText:{fontSize:14,color:C.skyInk},
  divider:{marginHorizontal:0,marginTop:0,marginBottom:14},examplesSection:{marginTop:0,paddingHorizontal:0,marginBottom:12,width:'100%'},sectionTitle:{fontSize:18,lineHeight:25,fontWeight:'700',color:C.ink,marginBottom:10},
  exampleCard:{...paper,padding:14,marginBottom:12,width:'100%'},exampleHeader:{marginBottom:8},exampleNum:{width:24,height:24,backgroundColor:C.gold,borderRadius:2},exampleNumText:{fontSize:14,lineHeight:20,color:C.goldInk},
  exampleSpeakBtn:{width:44,height:44,backgroundColor:C.blue,borderRadius:3,borderTopWidth:2,borderTopColor:C.blueLight,borderBottomWidth:3,borderBottomColor:C.blueEdge},exampleEn:{fontSize:17,lineHeight:24,paddingBottom:0,color:C.ink},exampleCn:{fontSize:15,lineHeight:22,paddingTop:0,marginTop:0,color:C.muted},
  favBtn:{width:44,height:44,alignItems:'center',justifyContent:'center'},noExampleHint:{...paper,padding:18},noExampleText:{fontSize:16,lineHeight:26,color:C.muted},
};
const practice:Styles={
  topBar:{paddingHorizontal:20,paddingVertical:8,backgroundColor:'transparent',borderBottomWidth:0},topTitle:heading,
  progressContainer:{paddingHorizontal:24,paddingVertical:14,backgroundColor:'transparent',borderBottomWidth:0,gap:12},progressBg:{height:7,backgroundColor:C.cream,borderRadius:2},progressFill:{height:7,backgroundColor:C.green,borderRadius:2},progressText:{fontSize:15,color:C.muted},
  stageIndicator:{marginHorizontal:22,marginBottom:8,backgroundColor:'transparent',borderRadius:0,gap:10},
  stageDot:{paddingHorizontal:15,paddingVertical:8,borderRadius:3,backgroundColor:C.cream},stageDotActive:{backgroundColor:C.peachInk},stageDotText:{fontSize:15,color:C.muted},stageDotTextActive:{color:C.white},
  cardArea:{flex:1,minHeight:0,marginTop:8,paddingHorizontal:20},card:{...paper,paddingHorizontal:16,paddingVertical:16,minHeight:0,justifyContent:'flex-start',gap:10,overflow:'hidden'},
  wordContainer:{maxWidth:'100%',width:'100%'},sentenceContainer:{maxWidth:'100%',width:'100%'},sentenceContainerLong:{maxWidth:'100%',width:'100%'},
  wordChar:{fontSize:42,lineHeight:56,fontWeight:'700'},wordCharHighlighted:{color:C.green},wordCharDim:{color:C.ink},
  sentenceWord:{fontSize:25,lineHeight:39},sentenceWordLong:{fontSize:21,lineHeight:34},sentenceCharHighlighted:{color:C.green},sentenceCharDim:{color:C.ink},sentenceCharHighlightedLong:{color:C.green},sentenceCharDimLong:{color:C.ink},
  transText:{fontSize:19,lineHeight:30,color:C.muted,marginTop:18,maxWidth:'100%',flexShrink:1},sentenceTransText:{fontSize:17,lineHeight:28,color:C.muted,marginTop:17,maxWidth:'100%',flexShrink:1},
  soundBtn:{backgroundColor:C.sky,minHeight:46,paddingHorizontal:18,paddingVertical:10,borderRadius:3,marginTop:0,flexShrink:0,maxWidth:'100%'},soundBtnText:{fontSize:16,color:C.skyInk,flexShrink:1,textAlign:'center'},
  bottomSection:{paddingTop:16,paddingBottom:16,backgroundColor:C.background,borderTopWidth:0},recordFixedRow:{height:112},recordBtnContainer:{width:88,height:88},recordBtn:{width:64,height:64,borderRadius:6,backgroundColor:C.pink,borderWidth:1,borderBottomWidth:3,borderColor:C.warmEdge,shadowOpacity:0},recordBtnActive:{backgroundColor:C.redBright,borderColor:'#76352C'},recordBtnTouchable:{width:88,height:88,borderRadius:6},
  recordBtnDisabled:{width:64,height:64,borderRadius:6,backgroundColor:C.cream,borderWidth:1,borderColor:C.outline},
  waveformInner:{width:64,height:64,borderRadius:6,backgroundColor:C.error,borderWidth:1,borderColor:'#76352C',shadowOpacity:0},waveform:{width:58,height:24,gap:1},waveformBar:{width:2,borderRadius:1},
  skipBtn:{right:0,top:22,bottom:'auto',paddingHorizontal:8,paddingVertical:10,backgroundColor:'transparent',borderWidth:0},
  recordHint:{left:0,right:0,bottom:0,textAlign:'center',fontSize:15,lineHeight:24,color:C.muted,marginTop:10},scoreBadge:{backgroundColor:C.gold,borderRadius:3},scoreBadgeText:{fontSize:16,color:C.goldInk},scoreBig:{fontSize:56,color:C.green},scoreFeedback:{fontSize:17,lineHeight:27,color:C.muted},
  skipBtnText:{fontSize:16,color:C.muted},retryBtn:{backgroundColor:C.peachInk},nextBtn:{backgroundColor:C.green,minHeight:54,borderRadius:3},
};
const conversation:Styles={
  container:{backgroundColor:C.callBackground},
  topBar:{backgroundColor:C.callBackground,borderBottomWidth:0,paddingHorizontal:20,paddingTop:12,paddingBottom:14},topBarTitle:heading,
  historyButton:{backgroundColor:C.violetLight,minHeight:44,paddingHorizontal:12,paddingVertical:10,borderRadius:3,borderWidth:0},historyButtonText:{fontSize:14,color:C.violetDeep},
  timerHint:{...subtitle,marginTop:7},centerArea:{flex:1,paddingHorizontal:24,paddingTop:16,paddingBottom:12},
  waveCircle:{width:120,height:120,backgroundColor:C.purple,borderWidth:1,borderColor:C.warmEdge,borderRadius:3},thinkingContainer:{alignItems:'center'},dot:{backgroundColor:C.violetDeep},
  statusText:{fontSize:19,lineHeight:29,color:C.ink,marginTop:24,textAlign:'center'},aiSpeechText:{fontSize:21,lineHeight:34,color:C.ink,marginTop:18,textAlign:'center'},
  chatPreviewArea:{marginHorizontal:20,marginBottom:8,maxHeight:230},chatScrollContent:{paddingVertical:8,gap:10},
  chatBubble:{paddingHorizontal:15,paddingVertical:12,borderRadius:4,maxWidth:'90%'},chatBubbleAI:{backgroundColor:C.sky,borderWidth:0,alignSelf:'flex-start'},chatBubbleUser:{backgroundColor:C.peach,borderWidth:0,alignSelf:'flex-end'},
  chatBubbleText:{fontSize:17,lineHeight:28},chatBubbleTextAI:{color:'#244C67'},chatBubbleTextUser:{color:'#7C412D'},
  bottomArea:{backgroundColor:C.callBackground,paddingHorizontal:20,paddingTop:14},startButton:{backgroundColor:C.violet,borderBottomWidth:3,borderBottomColor:C.violetDeep,borderTopWidth:2,borderTopColor:C.violetLight,minHeight:56,borderRadius:3},startButtonText:{fontSize:18,color:C.ink},endButton:{backgroundColor:C.error,minHeight:54,borderRadius:3},
};
const voice:Styles={
  sliderContainer:{backgroundColor:'transparent',padding:0},labelRow:{marginBottom:8},
  header:{paddingHorizontal:16,paddingVertical:10},headerTitle:{fontSize:22,color:C.ink},scrollContent:{paddingHorizontal:20,paddingTop:20,paddingBottom:30},
  sectionTitle:{fontSize:19,lineHeight:28,color:C.ink},card:{...paper,padding:20,marginTop:12},
  speedLabel:{fontSize:17,color:C.ink},speedValue:{fontSize:27,lineHeight:34,color:C.violetDeep,fontWeight:'700'},
  barRow:{gap:9,marginTop:0},bar:{flex:1,minWidth:0,height:44,marginHorizontal:0},stepBtn:{width:44,height:44,backgroundColor:C.pink,borderRadius:3,borderBottomWidth:3,borderBottomColor:C.warmEdge,borderTopWidth:2,borderTopColor:C.cream},track:{height:7,backgroundColor:C.cream,borderRadius:2},fill:{height:7,backgroundColor:C.violetDeep,borderRadius:2},
  thumb:{width:15,height:20,marginLeft:-7.5,backgroundColor:C.sun,borderWidth:1,borderColor:C.warmEdge,borderRadius:2},scaleLabel:{fontSize:14,color:C.muted},
  infoRow:{backgroundColor:C.sky,padding:14,borderRadius:3},infoText:{fontSize:15,lineHeight:25,color:C.violetDeep},
};
const settings:Styles={
  header:{paddingHorizontal:16,paddingVertical:4,paddingTop:4,paddingBottom:4},headerTitle:{fontSize:22,color:C.ink},
  content:{flex:1,minHeight:0,width:'100%',maxWidth:480,alignSelf:'center',paddingHorizontal:20,paddingTop:4},card:{...paper,padding:14,marginTop:10,marginBottom:0},sectionTitleRow:{marginBottom:8,gap:8},sectionTitle:{fontSize:16,lineHeight:24,color:C.muted},
  avatarRow:{paddingVertical:2,gap:12},avatarInfo:{flex:1,minWidth:0,marginLeft:0},avatarLabel:{fontSize:18,lineHeight:26,color:C.ink,fontWeight:'600'},avatarHint:{...subtitle,marginTop:2},
  divider:{marginVertical:6},row:{minHeight:52,gap:8,paddingVertical:8},rowLabel:{fontSize:16,lineHeight:23,color:C.ink,flex:0,flexBasis:'auto',flexShrink:0,marginLeft:2},rowValue:{fontSize:15,lineHeight:22,color:C.muted,flex:1,minWidth:0,marginRight:0,textAlign:'right'},
  bottomActions:{gap:12,marginTop:14},logoutBtn:{...paper,minHeight:52,paddingVertical:12,backgroundColor:C.cream},logoutText:{fontSize:17,lineHeight:24,color:C.ink},deleteBtn:{backgroundColor:'transparent',minHeight:52,paddingVertical:12,borderWidth:0},deleteText:{fontSize:15,lineHeight:24,color:C.error},
};
const history:Styles={
  topBar:{paddingHorizontal:16,paddingVertical:10,backgroundColor:C.background,borderBottomWidth:0},topBarTitle:{fontSize:23,color:C.ink},clearButton:{...back,backgroundColor:C.redPale,borderRadius:3},
  listContent:{paddingHorizontal:20,paddingTop:15,paddingBottom:28},card:{...paper,padding:18,marginBottom:12},cardTime:{fontSize:18,lineHeight:28,color:C.ink,fontWeight:'600'},cardDuration:{fontSize:15,color:C.violetDeep},cardMeta:{marginTop:11,gap:7},cardMetaText:{fontSize:15,color:C.muted},
  metaSection:{backgroundColor:C.violetLight,padding:16,marginHorizontal:20,marginTop:12,borderRadius:3},metaRow:{gap:9},metaText:{fontSize:15,lineHeight:25,color:C.violetDeep},
  msgBubble:{padding:15,borderRadius:4,marginBottom:15,maxWidth:'90%',borderWidth:0},msgBubbleAI:{backgroundColor:C.violetLight,alignSelf:'flex-start'},msgBubbleUser:{backgroundColor:C.pinkLight,alignSelf:'flex-end'},msgRole:{fontSize:14,lineHeight:21,marginBottom:5,fontWeight:'600'},msgRoleAI:{color:C.violetDeep},msgRoleUser:{color:C.pinkDeep},msgText:{fontSize:17,lineHeight:28},msgTextAI:{color:C.ink},msgTextUser:{color:C.ink},
};
const summary:Styles={
  topBar:{backgroundColor:C.background,borderBottomWidth:0,paddingVertical:12},topTitle:{fontSize:24,color:C.ink},scrollContent:{paddingHorizontal:20,paddingBottom:28},
  summaryCard:{...paper,padding:24,marginTop:16},summaryTitle:{fontSize:19,lineHeight:29,color:C.ink},summaryScore:{fontSize:52,lineHeight:66,color:C.green,fontWeight:'700'},summaryStars:{marginVertical:10},
  perfectBadge:{backgroundColor:C.gold,paddingHorizontal:12,paddingVertical:6,borderRadius:3},cardPrimaryBtn:{backgroundColor:C.green,minHeight:52,borderRadius:3},
  scoreList:{marginTop:16,marginHorizontal:0,padding:0,backgroundColor:'transparent',borderWidth:0},scoreCard:{...paper,paddingHorizontal:14,paddingVertical:8,marginBottom:8},scoreWord:{fontSize:21,lineHeight:27,color:C.ink,marginBottom:3,flexShrink:1},
  scoreRow:{paddingVertical:1,gap:8,flexWrap:'wrap'},scoreStageLabel:{fontSize:14,lineHeight:20,color:C.muted},scoreValueRow:{gap:5,flexShrink:1,flexWrap:'wrap',justifyContent:'flex-end'},scoreStarsSmall:{fontSize:16,lineHeight:22,letterSpacing:0},scoreValue:{fontSize:23,color:C.green,fontWeight:'700'},scoreLevelText:{fontSize:14,lineHeight:20,color:C.muted},
};
const auth:Styles={
  container:{backgroundColor:C.background,paddingHorizontal:0},header:{marginTop:0,marginBottom:0,alignItems:'center',paddingHorizontal:24,paddingTop:28,paddingBottom:24,backgroundColor:'transparent',borderBottomWidth:0},
  appName:{fontSize:30,lineHeight:40,fontWeight:'700',color:C.ink,marginTop:16},slogan:{fontSize:16,lineHeight:26,color:C.muted,marginTop:7},
  form:{paddingHorizontal:26,gap:0},inputContainer:{marginBottom:17},inputWrapper:{...field,minHeight:54,flexDirection:'row',alignItems:'center',gap:10},input:{fontSize:17,lineHeight:24,color:C.ink,flex:1,paddingVertical:12},
  toggleBtn:{...back},forgotBtn:{alignSelf:'flex-end',minHeight:44,justifyContent:'center',marginTop:-8},forgotText:{fontSize:15,color:C.purpleInk},
  mainBtnWrapper:{marginTop:12},mainBtn:{backgroundColor:C.purpleInk,minHeight:55,borderRadius:3,borderBottomWidth:3,borderBottomColor:'#463459'},mainBtnText:{fontSize:18,color:C.white,fontWeight:'700'},
  switchRow:{flexDirection:'row',justifyContent:'center',alignItems:'center',marginTop:22,gap:8},switchText:{fontSize:15,color:C.muted},switchLink:{fontSize:16,color:C.purpleInk,fontWeight:'600'},
  sendCodeBtn:{backgroundColor:C.sky,minHeight:54,borderWidth:1,borderColor:C.outline,borderRadius:3,paddingHorizontal:10},sendCodeBtnText:{fontSize:15,color:C.skyInk},sendCodeBtnDisabled:{backgroundColor:C.cream,opacity:.65},
};
const account:Styles={
  header:{paddingHorizontal:16,paddingVertical:10},headerTitle:{fontSize:22,color:C.ink},headerBtnText:{fontSize:16,color:C.purpleInk},
  content:{paddingHorizontal:24,paddingTop:28},inputItem:{marginBottom:21},inputWrapper:{...field,minHeight:54,flexDirection:'row',alignItems:'center'},input:{fontSize:18,lineHeight:26,color:C.ink,paddingVertical:13,flex:1},
  inputRow:{gap:9},codeBtn:{flex:0,flexShrink:0,width:110,minWidth:110,backgroundColor:C.sky,minHeight:54,paddingHorizontal:10,borderRadius:3,borderWidth:1,borderColor:C.outline},codeBtnText:{fontSize:15,lineHeight:22,color:C.skyInk},codeBtnDisabled:{backgroundColor:C.cream,opacity:.65},submitBtn:{backgroundColor:C.purpleInk,minHeight:54,borderRadius:3,marginTop:12},
  tip:{fontSize:15,lineHeight:26,color:C.muted,marginTop:18},hint:{fontSize:15,lineHeight:26,color:C.muted,marginTop:16},
  iconWrapper:{alignItems:'center',marginBottom:22},iconBg:{width:96,height:96,backgroundColor:C.leaf,borderRadius:4},title:{fontSize:24,lineHeight:34,color:C.ink,fontWeight:'700',textAlign:'center'},desc:{fontSize:16,lineHeight:27,color:C.muted,textAlign:'center',marginTop:12},bindBtn:{backgroundColor:C.green,minHeight:54,borderRadius:3,marginTop:28},
};
const camera:Styles={
  container:{backgroundColor:'#000000'},previewContainer:{backgroundColor:C.background},previewImageArea:{backgroundColor:'#000000'},
  closeButton:{width:44,height:44,minHeight:44,minWidth:44,backgroundColor:'rgba(0,0,0,0.55)',borderWidth:0,borderRadius:3},
  shutterOuterRing:{borderRadius:8,borderWidth:3,borderColor:C.white},shutterInnerCircle:{backgroundColor:C.gold,borderRadius:4},
  permissionContainer:{backgroundColor:C.background,paddingHorizontal:28,justifyContent:'center',alignItems:'center'},permissionTitle:{fontSize:23,lineHeight:32,color:C.ink,fontWeight:'700',marginTop:20},permissionDescription:{fontSize:16,lineHeight:27,color:C.muted,textAlign:'center',marginTop:10},permissionButton:{backgroundColor:C.primary,minHeight:54,borderRadius:3,marginTop:25},
  topArea:{paddingHorizontal:16},searchBarContainer:{backgroundColor:C.surface,borderWidth:1,borderColor:C.outline,borderRadius:3,minHeight:48},searchInput:{fontSize:16,color:C.ink},
  previewControlsBar:{backgroundColor:C.background,flexGrow:0,flexShrink:0,paddingHorizontal:20,paddingTop:14,paddingBottom:14},previewControlsInner:{width:'100%',maxWidth:400,alignSelf:'center',paddingHorizontal:0,gap:12},dockActionBtn:{flex:1,minWidth:0,height:52,minHeight:52,borderRadius:3,borderWidth:1,borderColor:C.outline},retakeBtn:{backgroundColor:C.surface},analyzeBtn:{backgroundColor:C.primary},analyzedBtn:{backgroundColor:C.skyInk},dockActionText:{fontSize:17,fontWeight:'600'},
  detailCard:{...paper,padding:18},detailCardContent:{padding:0},wordLabel:{fontSize:27,lineHeight:35,color:C.ink},wordTranslation:{fontSize:17,lineHeight:27,color:C.muted,marginTop:7},speakButton:{width:44,height:44,backgroundColor:C.sky,borderRadius:3},
  phrasesTitle:{fontSize:18,color:C.ink,marginTop:15,marginBottom:10},phraseEn:{fontSize:18,lineHeight:29,color:C.ink},phraseCn:{fontSize:16,lineHeight:26,color:C.muted,marginTop:7},phraseItem:{paddingVertical:13},phraseSpeakBtn:{width:44,height:44,backgroundColor:C.sky,borderRadius:3},
  autoSavedBadge:{backgroundColor:C.leaf,paddingHorizontal:8,paddingVertical:5,borderRadius:2},autoSavedBadgeText:{fontSize:14,color:C.green},
  modalContent:{...paper,padding:20},modalTitle:{fontSize:23,color:C.ink},searchWordLabel:{fontSize:28,color:C.ink},searchWordTranslation:{fontSize:18,lineHeight:28,color:C.muted},searchPhraseEn:{fontSize:18,lineHeight:29,color:C.ink},searchPhraseCn:{fontSize:16,lineHeight:26,color:C.muted},
  modelLoadingBanner:{backgroundColor:C.surface,borderWidth:1,borderColor:C.outline,padding:12,borderRadius:3},modelLoadingText:{fontSize:14,color:C.ink},
};

export function cottagePageStyles(page:string):Styles{
  if(page.includes('star-button'))return {container:{backgroundColor:'transparent',minWidth:44,minHeight:44,padding:4}};
  if(page.includes('detection-overlay'))return {
    container:{backgroundColor:'transparent'},
    dotDefaultBorder:{borderWidth:2,borderColor:C.peachInk},dotSelectedBorder:{borderWidth:2,borderColor:C.goldInk},
    tooltip:{backgroundColor:C.ink,borderRadius:3,paddingHorizontal:12,paddingVertical:8},tooltipText:{fontSize:15,lineHeight:22,color:C.white},
  };
  let specific:Styles={};
  if(page.includes('index.tsx'))specific=home;
  else if(page.includes('vocabulary'))specific=vocabulary;
  else if(page.includes('word-detail'))specific=detail;
  else if(page.includes('search'))specific=search;
  else if(page.includes('evaluation-summary'))specific=summary;
  else if(page.includes('practice'))specific=practice;
  else if(page.includes('ai-conversation'))specific=conversation;
  else if(page.includes('oral-history'))specific=history;
  else if(page.includes('settings-detail'))specific=settings;
  else if(page.includes('settings'))specific=voice;
  else if(page.includes('login')||page.includes('register'))specific=auth;
  else if(page.includes('bind-')||page.includes('nickname'))specific=account;
  else if(page.includes('camera'))specific=camera;
  return Object.fromEntries([...new Set([...Object.keys(common),...Object.keys(specific)])].map(name=>[name,{...common[name],...specific[name]}]));
}

