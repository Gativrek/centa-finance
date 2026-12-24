// sprouty-lines.js — Everything Sprouty / Brotinho says (EN/PT), plus his UI strings
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Hand-written lines, filled with the user's own numbers: no AI, nothing leaves the phone.
// Each entry is [gentle, blunt, coach, facts]; a tone may hold a list of variants (one is
// used per day). {amt}, {avg} and {short} are money and follow "hide amounts".
// House rules: tease the spending, never the person; no investment advice; only claim
// what the app can actually know.

const SPROUTY_TONES = ['gentle', 'blunt', 'coach', 'facts'];

const SPROUTY_LINES = {
  pt: {
    // Month overview
    early: [
      'O mês está só começando. Vá anotando, que eu acompanho com você.',
      'Mês novinho. Ainda não deu tempo de fazer estrago.',
      'Começo de mês: anote tudo nos primeiros dias, é o que deixa a previsão certa.',
      'Poucos dias de dados. A previsão aparece a partir do terceiro dia.'],
    nomoney: [
      'Já vi seus gastos, mas ainda não sei quanto entra. Anote sua renda e eu digo como o mês está.',
      'Sei quanto sai, não sei quanto entra. Suspense demais para mim.',
      'Primeiro passo: anote sua renda do mês. Sem ela não dá para planejar.',
      'Sem renda registrada neste mês. Não é possível calcular a sobra.'],
    calm: [
      ['Está tudo no ritmo. Mantendo assim, sobram uns {amt} no fim do mês.', 'Mês tranquilo até aqui. A previsão é sobrar uns {amt}. Bom trabalho.'],
      ['Mês sob controle. Nem tenho do que reclamar, o que é raro.', 'Previsão de sobrar {amt}. Não vá gastar só porque eu contei.'],
      ['No ritmo. Mantendo assim, sobram uns {amt}. Decida agora para onde eles vão.', 'Bom ritmo. Próximo passo: separar parte dos {amt} que devem sobrar.'],
      'Previsão para o fim do mês: sobram {amt}.'],
    tight: [
      ['Está um pouco apertado, mas dá para ajustar. Com até {amt} por dia, o mês fecha no azul.', 'O ritmo está acima do que cabe no mês. Nada que uns dias mais leves não resolvam.'],
      ['Nesse ritmo, o dinheiro acaba antes do mês.', 'Seu dinheiro e o fim do mês marcaram um encontro. O dinheiro não vai chegar.'],
      ['Para fechar no azul: no máximo {amt} por dia até o fim do mês.', 'Limite do dia: {amt}. Escolha um gasto para cortar hoje.'],
      'Nesse ritmo, faltam {short} no fim do mês. Livre por dia: {amt}.'],
    over: [
      'O mês passou {amt} do que entrou. Acontece. Vamos segurar o que der até ele virar.',
      '{amt} além do que entrou. O mês acabou, só esqueceram de avisar o calendário.',
      'Passou {amt}. Agora é só o essencial até o mês virar, e um orçamento para o próximo.',
      'Gastos, poupança e contas passam a renda do mês em {amt}.'],
    // Reactions
    bill: [
      'Lembrete: {name}, {amt}, vence amanhã.',
      '{name} vence amanhã, {amt}. Fingir que não viu não adia.',
      '{name}, {amt}, amanhã. Resolva hoje e tire isso da cabeça.',
      '{name}: {amt}, vence amanhã.'],
    bills: [
      'Lembrete: {n} contas vencem amanhã, {amt} no total.',
      '{n} contas amanhã, {amt}. Elas combinaram isso.',
      '{n} contas amanhã, {amt}. Separe o valor hoje.',
      '{n} contas vencem amanhã. Total: {amt}.'],
    goal: [
      '{name}: {amt} guardados, meta completa. Você construiu isso aos poucos, vale comemorar.',
      '{name}: {amt} guardados e intocados. Confesso que duvidei.',
      '{name} completa, com {amt}. Escolha a próxima meta enquanto o hábito está quente.',
      'Meta {name} concluída: {amt}.'],
    salary: [
      'Entrou {amt} de salário. Bom momento para separar a parte das metas antes de gastar.',
      '{amt} na conta. Agora vem a parte difícil: chegar no fim do mês com algum.',
      'Entrou {amt}. Separe a parte das metas agora, o resto segue o orçamento.',
      'Salário recebido: {amt}.'],
    inst: [
      'Última parcela de {name} paga. No mês que vem, {amt} a menos na fatura.',
      'Acabaram as {of} parcelas de {name}. Por favor, não comece outras amanhã.',
      'Fim das parcelas de {name}. Mande os {amt} que sobram por mês para uma meta.',
      '{name}: parcela {of} de {of}, {amt}. Sem mais parcelas desta compra.'],
    away: [
      'Que bom te ver de novo. Quer revisar os últimos {n} dias com calma?',
      '{n} dias de sumiço. Os gastos não sumiram junto, pode ter certeza.',
      '{n} dias sem abrir. Comece pelo extrato: 5 minutos e está em dia.',
      'Último acesso: há {n} dias.'],
    streak: [
      '{n} dias seguidos anotando. Esse hábito é o que faz o resto funcionar.',
      '{n} dias seguidos anotando. Quem é você e o que fez com o dono deste celular?',
      '{n} dias de sequência. Um lançamento por dia já mantém.',
      'Sequência: {n} dias com lançamentos.'],
    big: [
      '{amt} em {cat} é bem acima do seu normal. Se foi planejado, tudo certo.',
      '{amt} de uma vez em {cat}. Espero que tenha valido cada centavo.',
      '{amt} fora do padrão em {cat}. Para compensar, segure outra categoria até o fim do mês.',
      '{amt} em {cat}. Sua média nessa categoria: {avg} por mês.'],
    late: [
      'Anotado às {time}. Se bater a dúvida sobre esse gasto, amanhã você olha com calma.',
      'São {time}. Ou foi compra de madrugada, ou você me deixou para o fim do dia.',
      'Regra para a noite: se for compra online, deixe no carrinho e decida de manhã.',
      'Gasto anotado às {time}.'],
    invest: [
      '{amt} investidos. Seu eu do futuro agradece.',
      '{amt} aplicados em vez de gastos. Fiquei impressionado, de verdade.',
      'Aporte de {amt} feito. Se couber no orçamento, repita no mês que vem.',
      'Aporte: {amt}. No ano: {total}.'],
    investbest: [
      '{amt} investidos, e este já é o seu melhor mês do ano. Que orgulho.',
      '{amt} aplicados e recorde do ano. Vou precisar rever a minha opinião sobre você.',
      'Aporte de {amt}, seu maior mês do ano. Anote o que funcionou.',
      'Aporte: {amt}. Maior mês do ano. Total: {total}.'],
    stale: [
      'Faz {n} dias que você não confere {name}. Quando puder, veja quanto tem lá.',
      '{name} está sem conferir há {n} dias. O número que eu tenho já virou lenda.',
      'Confira {name} hoje: abra o app do banco, copie o valor, pronto. Já são {n} dias.',
      '{name}: última conferência há {n} dias.'],
    // Monthly recap
    r_pos: [
      'O mês fechou no azul, com {amt} de sobra. Muito bem.',
      'Sobrou {amt}. Eu tinha um discurso pronto para o contrário.',
      'Sobrou {amt}. Dê um destino a esse dinheiro antes que ele encontre um sozinho.',
      'Resultado do mês: {amt} positivos.'],
    r_neg: [
      'O mês passou {amt} do que entrou. Mês novo, página nova.',
      'Faltaram {amt}. O mês passado não quer falar sobre isso.',
      'Faltaram {amt}. Neste mês, comece definindo um limite para a categoria que mais pesou.',
      'Resultado do mês: {amt} negativos.'],
    r_less: [
      'Você gastou {amt} a menos que em {prev}. Dá para sentir a diferença.',
      '{amt} a menos que em {prev}. Viu? Quando você quer, você consegue.',
      '{amt} a menos que em {prev}. Repita o que funcionou.',
      'Gastos {amt} abaixo de {prev}.'],
    r_more: [
      'Os gastos subiram {amt} em relação a {prev}. Vale olhar com calma de onde veio.',
      '{amt} a mais que em {prev}. Alguém se empolgou.',
      '{amt} a mais que em {prev}. Escolha uma categoria para segurar neste mês.',
      'Gastos {amt} acima de {prev}.'],
    r_saved: [
      'E ainda guardou {amt}. Seu eu do futuro agradece.',
      'Guardou {amt}. Estou quase orgulhoso.',
      'Guardou {amt}. Neste mês, tente guardar logo que a renda entrar.',
      'Guardado no mês: {amt}.'],
    r_nosave: [
      'Não deu para guardar dessa vez. Um valor pequeno neste mês já é um começo.',
      'Guardado no mês: nada. O cofrinho mandou lembranças.',
      'Nada guardado. Neste mês, separe um valor fixo no dia em que a renda entrar.',
      'Guardado no mês: nada.'],
  },
  en: {
    early: [
      'The month is just getting started. Keep logging and I’ll follow along.',
      'Brand new month. Not enough time to do any damage yet.',
      'Start of the month: log everything in the first few days, that’s what makes the forecast right.',
      'Only a few days of data. The forecast appears from the third day.'],
    nomoney: [
      'I can see what you’ve spent, but not what comes in. Add your income and I’ll tell you how the month looks.',
      'I know what goes out, not what comes in. Too much suspense for me.',
      'First step: add this month’s income. There’s no plan without it.',
      'No income logged this month. The leftover can’t be calculated.'],
    calm: [
      ['Everything is on pace. Keep it up and you’ll have about {amt} left at month end.', 'A calm month so far. You’re heading for about {amt} left over. Nice work.'],
      ['Month under control. I have nothing to complain about, which is rare.', 'You’re heading for {amt} left over. Don’t spend it just because I told you.'],
      ['On pace. Keep it up and about {amt} is left. Decide now where it goes.', 'Good pace. Next step: set aside part of the {amt} you’re likely to have left.'],
      'Month-end forecast: {amt} left.'],
    tight: [
      ['It’s a bit tight, but fixable. At up to {amt} a day, the month still ends in the black.', 'The pace is above what fits this month. A few lighter days will fix it.'],
      ['At this pace, the money runs out before the month does.', 'Your money and the end of the month had a date. The money isn’t going to make it.'],
      ['To end in the black: {amt} a day at most until month end.', 'Today’s limit: {amt}. Pick one thing to skip.'],
      'At this pace, you’ll be {short} short at month end. Free per day: {amt}.'],
    over: [
      'The month is {amt} over what came in. It happens. Let’s hold back where we can until it turns.',
      '{amt} over what came in. The month is done, nobody told the calendar.',
      '{amt} over. Essentials only until the month turns, then a budget for the next one.',
      'Spending, savings and bills exceed this month’s income by {amt}.'],
    bill: [
      'Reminder: {name}, {amt}, is due tomorrow.',
      '{name} is due tomorrow, {amt}. Pretending you didn’t see it won’t move the date.',
      '{name}, {amt}, tomorrow. Sort it today and get it off your mind.',
      '{name}: {amt}, due tomorrow.'],
    bills: [
      'Reminder: {n} bills are due tomorrow, {amt} in total.',
      '{n} bills tomorrow, {amt}. They planned this.',
      '{n} bills tomorrow, {amt}. Set the money aside today.',
      '{n} bills due tomorrow. Total: {amt}.'],
    goal: [
      '{name}: {amt} saved, goal complete. You built this bit by bit, and it’s worth celebrating.',
      '{name}: {amt} saved and untouched. I admit I had doubts.',
      '{name} is complete at {amt}. Pick the next goal while the habit is warm.',
      'Goal {name} completed: {amt}.'],
    salary: [
      'Your pay of {amt} is in. A good moment to set the goals money aside before spending.',
      '{amt} in the bank. Now the hard part: reaching month end with some of it.',
      '{amt} is in. Set aside the goals money now, the rest follows the budget.',
      'Salary received: {amt}.'],
    inst: [
      'Last installment of {name} paid. That’s {amt} less on next month’s card bill.',
      'All {of} installments of {name} are done. Please don’t start new ones tomorrow.',
      '{name} is paid off. Send the {amt} a month it frees up to a goal.',
      '{name}: installment {of} of {of}, {amt}. Nothing left on this purchase.'],
    away: [
      'Good to see you again. Want to go over the last {n} days, no rush?',
      '{n} days missing. The spending didn’t go missing with you, I’m sure.',
      '{n} days without opening. Start with your bank statement: 5 minutes and you’re caught up.',
      'Last opened {n} days ago.'],
    streak: [
      '{n} days in a row logging. That habit is what makes the rest work.',
      '{n} days in a row logging. Who are you and what did you do with this phone’s owner?',
      'A {n}-day streak. One entry a day keeps it going.',
      'Streak: {n} days with entries.'],
    big: [
      '{amt} on {cat} is well above your usual. If it was planned, all good.',
      '{amt} in one go on {cat}. I hope it was worth every cent.',
      '{amt} is out of pattern for {cat}. To make up for it, hold back another category until month end.',
      '{amt} on {cat}. Your average there: {avg} a month.'],
    late: [
      'Logged at {time}. If you have doubts about this one, look at it tomorrow with fresh eyes.',
      'It’s {time}. Either this was a late-night purchase or you left me for the end of the day.',
      'Night rule: if it’s online shopping, leave it in the cart and decide in the morning.',
      'Expense logged at {time}.'],
    invest: [
      '{amt} invested. Future you says thanks.',
      '{amt} put away instead of spent. I’m impressed, honestly.',
      'Deposit of {amt} done. If the budget allows, repeat it next month.',
      'Deposit: {amt}. This year: {total}.'],
    investbest: [
      '{amt} invested, and this is already your best month of the year. So proud.',
      '{amt} put away and a record for the year. I may have to revise my opinion of you.',
      'Deposit of {amt}, your biggest month of the year. Note what worked.',
      'Deposit: {amt}. Biggest month of the year. Total: {total}.'],
    stale: [
      'You haven’t checked {name} in {n} days. When you can, see how much is there.',
      '{name} hasn’t been checked in {n} days. The number I have is a legend by now.',
      'Check {name} today: open the bank app, copy the value, done. It’s been {n} days.',
      '{name}: last checked {n} days ago.'],
    r_pos: [
      'The month ended in the black with {amt} left. Well done.',
      '{amt} left over. I had a speech ready for the opposite.',
      '{amt} left over. Give that money a job before it finds one itself.',
      'Month result: {amt} positive.'],
    r_neg: [
      'The month went {amt} over what came in. New month, new page.',
      '{amt} short. Last month would rather not talk about it.',
      '{amt} short. This month, start by setting a limit on the category that weighed most.',
      'Month result: {amt} negative.'],
    r_less: [
      'You spent {amt} less than in {prev}. It shows.',
      '{amt} less than in {prev}. See? You can do it when you want to.',
      '{amt} less than in {prev}. Repeat what worked.',
      'Spending {amt} below {prev}.'],
    r_more: [
      'Spending went up {amt} from {prev}. Worth a calm look at where it came from.',
      '{amt} more than in {prev}. Someone got carried away.',
      '{amt} more than in {prev}. Pick one category to hold back this month.',
      'Spending {amt} above {prev}.'],
    r_saved: [
      'And you still saved {amt}. Future you says thanks.',
      'You saved {amt}. I’m almost proud.',
      'You saved {amt}. This month, try saving as soon as the income arrives.',
      'Saved this month: {amt}.'],
    r_nosave: [
      'Saving didn’t happen this time. A small amount this month is already a start.',
      'Saved: nothing. The piggy bank sends its regards.',
      'Nothing saved. This month, set a fixed amount aside the day the income arrives.',
      'Saved this month: nothing.'],
  },
};

// UI strings: merged into the main dictionary, so tr() and data-i18n work as usual.
Object.assign(I18N.pt, {
  sprouty: 'Brotinho',
  sp_you_sub: 'Comentários sobre o seu mês',
  sp_intro_title: 'Oi, eu sou o Brotinho',
  sp_intro_text: 'Vou ficar de olho no seu mês e comentar o que eu notar. Como você prefere que eu fale?',
  sp_intro_ok: 'Começar', sp_intro_no: 'Não, obrigado',
  sp_off_toast: 'Tudo bem. Se mudar de ideia, estou em Você › Brotinho',
  sp_home: 'Visão do mês', sp_home_sub: 'O card dele no Início',
  sp_react: 'Reações', sp_react_sub: 'Quando algo acontece, até 3 por dia. Lembretes de contas não contam',
  sp_recap: 'Resumo do mês', sp_recap_sub: 'Uma vez, quando o mês vira',
  sp_anim: 'Animações', sp_anim_sub: 'Desligadas, ele só muda de cara',
  sp_tone: 'Tom',
  sp_t_gentle: 'Gentil', sp_t_blunt: 'Sem filtro', sp_t_coach: 'Treinador', sp_t_facts: 'Só os fatos',
  sp_t_gentle_sub: 'Encoraja, sem cobrar', sp_t_blunt_sub: 'Fala na cara, com humor', sp_t_coach_sub: 'Sempre com um próximo passo', sp_t_facts_sub: 'Números, sem opinião',
  sp_note: 'Os comentários são montados no seu celular, com os seus números. Nada é enviado para fora, e ele não recomenda investimentos.',
  sp_h_early: 'Seu mês está começando', sp_h_nomoney: 'Falta a sua renda', sp_h_calm: 'Seu mês está tranquilo', sp_h_tight: 'Seu mês está apertado', sp_h_over: 'Seu mês passou do limite',
  sp_f_pace: 'Ritmo de gastos', sp_f_saved: 'Guardado', sp_f_next: 'Próxima conta', sp_f_bills: 'Contas até o fim do mês',
  sp_pace_below: '{n}% abaixo de {prev}', sp_pace_above: '{n}% acima de {prev}', sp_pace_same: 'Igual a {prev}',
  sp_a_save: 'Guardar para {name}', sp_a_insights: 'Ver Análises', sp_a_income: 'Adicionar renda', sp_a_bills: 'Ver contas', sp_a_goals: 'Ver metas', sp_a_tx: 'Ver lançamentos', sp_a_where: 'Ver para onde foi',
  sp_bill: '{name} vence amanhã', sp_bills: '{n} contas vencem amanhã', sp_goal: 'Meta concluída', sp_salary: 'Salário recebido', sp_inst: 'Última parcela', sp_away: 'Você voltou', sp_streak: '{n} dias seguidos', sp_big: 'Gasto acima do normal', sp_late: 'Tarde da noite', sp_invest: 'Aporte feito', sp_stale: 'Hora de conferir {name}', sp_a_inv: 'Ver investimentos',
  sp_dismiss: 'Dispensar', sp_recap_title: '{month} em resumo', sp_recap_by: 'Por Brotinho',
  sp_r_left: 'Sobrou', sp_r_short: 'Faltou', sp_r_spent: 'Gastos', sp_r_saved: 'Guardado', sp_r_top: 'Maior gasto',
});
Object.assign(I18N.en, {
  sprouty: 'Sprouty',
  sp_you_sub: 'Comments on your month',
  sp_intro_title: 'Hi, I’m Sprouty',
  sp_intro_text: 'I’ll keep an eye on your month and comment on what I notice. How should I talk to you?',
  sp_intro_ok: 'Start', sp_intro_no: 'No, thanks',
  sp_off_toast: 'No problem. If you change your mind, I’m in You › Sprouty',
  sp_home: 'Month overview', sp_home_sub: 'His card on Home',
  sp_react: 'Reactions', sp_react_sub: 'When something happens, up to 3 a day. Bill reminders don’t count',
  sp_recap: 'Monthly recap', sp_recap_sub: 'Once, when the month turns',
  sp_anim: 'Animations', sp_anim_sub: 'When off, only his face changes',
  sp_tone: 'Tone',
  sp_t_gentle: 'Gentle', sp_t_blunt: 'No filter', sp_t_coach: 'Coach', sp_t_facts: 'Just the facts',
  sp_t_gentle_sub: 'Encouraging, never pushy', sp_t_blunt_sub: 'Blunt, with humor', sp_t_coach_sub: 'Always a next step', sp_t_facts_sub: 'Numbers, no opinion',
  sp_note: 'Comments are put together on your phone from your own numbers. Nothing is sent anywhere, and he doesn’t recommend investments.',
  sp_h_early: 'Your month is starting', sp_h_nomoney: 'Your income is missing', sp_h_calm: 'Your month is on track', sp_h_tight: 'Your month is tight', sp_h_over: 'Your month is over the limit',
  sp_f_pace: 'Spending pace', sp_f_saved: 'Saved', sp_f_next: 'Next bill', sp_f_bills: 'Bills until month end',
  sp_pace_below: '{n}% below {prev}', sp_pace_above: '{n}% above {prev}', sp_pace_same: 'Same as {prev}',
  sp_a_save: 'Save toward {name}', sp_a_insights: 'See Insights', sp_a_income: 'Add income', sp_a_bills: 'See bills', sp_a_goals: 'See goals', sp_a_tx: 'See transactions', sp_a_where: 'See where it went',
  sp_bill: '{name} is due tomorrow', sp_bills: '{n} bills due tomorrow', sp_goal: 'Goal complete', sp_salary: 'Salary received', sp_inst: 'Last installment', sp_away: 'You’re back', sp_streak: '{n} days in a row', sp_big: 'Above your usual', sp_late: 'Late at night', sp_invest: 'Deposit made', sp_stale: 'Time to check {name}', sp_a_inv: 'See investments',
  sp_dismiss: 'Dismiss', sp_recap_title: '{month} recap', sp_recap_by: 'By Sprouty',
  sp_r_left: 'Left over', sp_r_short: 'Short', sp_r_spent: 'Spent', sp_r_saved: 'Saved', sp_r_top: 'Top category',
});
