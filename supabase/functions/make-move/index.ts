import { createClient } from "npm:@supabase/supabase-js@2";
import { Chess } from "npm:chess.js@1.4.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return response({ error: "Authentication required" }, 401);
    }

    const token = authHeader.replace("Bearer ", "");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authClient = createClient(supabaseUrl, anonKey);

    const { data: userData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !userData.user) {
      return response({ error: "Invalid session" }, 401);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { gameId, from, to, promotion } = await req.json();

    if (
      typeof gameId !== "string" ||
      typeof from !== "string" ||
      typeof to !== "string"
    ) {
      return response({ error: "Invalid move request" }, 400);
    }

    const { data: game, error: gameError } = await admin
      .from("game_sessions")
      .select("*")
      .eq("id", gameId)
      .maybeSingle();

    if (gameError || !game) {
      return response({ error: "Game not found" }, 404);
    }

    const userId = userData.user.id;

    if (userId !== game.white_player && userId !== game.black_player) {
      return response({ error: "You are not a player in this game" }, 403);
    }

    if (game.status !== "active") {
      return response({ error: "This game is not active" }, 400);
    }

    const playerColor = userId === game.white_player ? "w" : "b";

    if (playerColor !== game.turn) {
      return response({ error: "It is not your turn" }, 403);
    }

    const chess = game.fen === "start"
      ? new Chess()
      : new Chess(game.fen);

   let move;

try {
  move = chess.move({
    from,
    to,
    ...(promotion ? { promotion } : {}),
  });
} catch {
  return response({ error: "Illegal move" }, 400);
}

    const nextStatus = chess.isGameOver() ? "completed" : "active";

    // Compare the old position and turn to prevent simultaneous moves
    // from overwriting one another.
    const { data: updatedGame, error: updateError } = await admin
      .from("game_sessions")
      .update({
        fen: chess.fen(),
        pgn: chess.pgn(),
        moves: chess.history({ verbose: true }),
        turn: chess.turn(),
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", gameId)
      .eq("fen", game.fen)
      .eq("turn", game.turn)
      .eq("status", "active")
      .select()
      .maybeSingle();

    if (updateError) {
      throw updateError;
    }

    if (!updatedGame) {
      return response({
        error: "The game changed. Refresh and try again.",
      }, 409);
    }

    return response({
      success: true,
      fen: updatedGame.fen,
      turn: updatedGame.turn,
      moves: updatedGame.moves,
      pgn: updatedGame.pgn,
      status: updatedGame.status,
    });
  } catch (error) {
    console.error("Move processing error:", error);
    return response({ error: "Unable to process move" }, 500);
  }
});