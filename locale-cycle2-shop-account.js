/* Exact, append-only EN presentation for observed login/reward UI.
   Existing locale entries, canonical saves and embedded Russian artwork remain unchanged. */
(function(w){
'use strict';
const L=w.TowerboundLocale;
if(!L)return;
L.register({}, {
  "Вход в игру":"Sign in to play",
  "Войди в аккаунт или зарегистрируйся, чтобы создать персонажа и сохранить прогресс.":"Sign in or create an account to make a hero and save your progress.",
  "Логин от 3 до 32 знаков. Латиница, цифры, точка, дефис и _":"Username: 3–32 characters. Latin letters, digits, dot, hyphen and underscore.",
  "или":"or",
  "Зарегистрироваться":"Create account",
  "в облаке":"in the cloud",
  "в безопасности":"stays safe",
  "Синхронизация":"Sync",
  "на всех устройствах":"across devices",
  "Синхронизация сохранения":"Syncing your save",
  "ПОВТОРИТЬ ЗАГРУЗКУ":"RETRY LOAD",
  "ВОЙТИ В ДРУГОЙ АККАУНТ":"SIGN IN TO ANOTHER ACCOUNT",
  "Не удалось подтвердить облачное сохранение. Прогресс на устройстве не изменён. Повтори загрузку или войди заново.":"Cloud save could not be verified. Progress on this device is unchanged. Retry loading or sign in again.",
  "Ежедневные награды и достижения":"Daily rewards and achievements",
  "ЕЖЕДНЕВНАЯ НАГРАДА":"DAILY REWARD",
  "СУНДУК НАГРАД":"REWARD CHEST",
  "Награда готова к получению":"Your reward is ready to claim",
  "ОТКРЫТЬ СУНДУК":"OPEN CHEST",
  "ДОСТИЖЕНИЯ":"ACHIEVEMENTS",
  "Выполняй задания, покоряй этажи и получай постоянные награды.":"Complete quests, climb floors and earn lasting rewards.",
  "Получено достижений":"Achievements earned",
  "Этаж Башни":"Tower floor"
});
})(window);
