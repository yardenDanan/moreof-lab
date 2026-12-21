import { plan, replay } from "./experiment.js";
import { preferences } from "./personal.js";
import { control, expire } from "./dispatch.js";
export function apply(state, action, id, now) {
  expire(state, Date.parse(now));
  const { tasks, events } = state;
  const index = tasks.findIndex((t) => t.id === action.id);
  const task = tasks[index];
  let label;
  switch (action.type) {
    case "design":
      state.design = plan(
        state.preferences,
        action.more,
        action.less,
        action.visits,
      );
      label = "Saved synthetic comparison plan";
      break;
    case "rehearse":
      if (!state.design || state.mode === "stopped") {
        throw Error("Blocked");
      }
      state.design.result = replay(state.design);
      state.design.completed = now;
      label = "Ran synthetic comparison · no account activity";
      break;
    case "preferences":
      delete state.design;
      state.preferences = preferences(action);
      label = "Updated private topic preferences";
      break;
    case "add": {
      const title = typeof action.title === "string" && action.title.trim();
      if (!title || title.length > 120 || tasks.length >= 100) {
        throw Error("Invalid task");
      }
      tasks.push({ id, title, done: false });
      label = "Added " + title;
      break;
    }
    case "promote":
      if (!task || task.done) {
        throw Error("Invalid priority");
      }
      tasks.splice(index, 1);
      tasks.unshift(task);
      label = "Prioritized " + task.title;
      break;
    case "toggle":
      if (!task) {
        throw Error("Unknown task");
      }
      task.done = !task.done;
      label = (task.done ? "Completed " : "Reopened ") + task.title;
      break;
    case "budget": {
      const { minutes, runs, reserve } = action;
      if (
        ![minutes, runs, reserve].every(Number.isInteger) ||
        minutes < 0 ||
        minutes > 1440 ||
        runs < 0 ||
        runs > 100 ||
        reserve < 0 ||
        reserve > 100
      ) {
        throw Error("Invalid limits");
      }
      state.budget = { minutes, runs, reserve };
      label =
        "Saved limits · " +
        minutes +
        " min · " +
        runs +
        " runs · " +
        reserve +
        "% reserve";
      break;
    }
    case "stop":
    case "pause":
    case "resume":
    case "clear":
      label = control(state, action.type);
      break;
    default:
      throw Error("Unknown action");
  }
  events.unshift({ label, now });
  events.length = Math.min(events.length, 50);
  return state;
}
