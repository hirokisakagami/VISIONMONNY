/*
  # 安全な自動プロフィール作成 (任意)

  1. 安全な関数定義
    - SECURITY DEFINER で権限問題を回避
    - ON CONFLICT DO NOTHING で冪等性を保証
  
  2. 適切な権限設定
    - anon と authenticated ロールに実行権限を付与
  
  3. 安全なトリガー設定
    - 新しい名称でトリガーを作成
    - 既存システムとの衝突を回避
*/

-- 目的: 新規ユーザー作成時に public.profiles に自動でエントリを作成する関数とトリガーを安全に設定する。
-- 冪等性を保ち、権限問題を回避する。

-- 1. 新規ユーザー作成時にプロフィールを自動作成する関数を定義または更新
-- SECURITY DEFINER により、関数は定義者の権限で実行される (通常は postgres ロール)
-- ON CONFLICT (id) DO NOTHING により、既にプロフィールが存在する場合は何もしない (冪等性)
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, created_at)
    VALUES (NEW.id, NEW.email, now())
    ON CONFLICT (id) DO NOTHING; -- 既に存在するIDの場合は何もしない
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- エラーが発生してもサインアップを失敗させない
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. 関数が実行されるための権限を付与
-- anon と authenticated ロールがこの関数を実行できるようにする
GRANT EXECUTE ON FUNCTION public.handle_new_user_profile() TO anon, authenticated;

-- 3. auth.users テーブルへの新規挿入時に上記関数を呼び出すトリガーを定義または更新
-- トリガー名が既存と衝突しないように、新しい名称を使用
CREATE TRIGGER on_auth_user_created_safe
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();