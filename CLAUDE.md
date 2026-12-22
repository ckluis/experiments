# Working on this repo

Changes here are handled in one place: the owner's Claude project named "_Experiments". Two sessions once added the
same project within two minutes of each other, so please don't edit this repo or open a pull request from anywhere else.

If you are a Claude session outside that project:

1. Message the project's main chat with what should change, and any links or facts it needs. `resolve_project_session`
   finds the chat and `send_message` reaches it.
2. Leave the change to the project.
3. If you don't have those tools, tell the owner what should change instead of making the change.

Sessions inside the project work as usual. [README.md](README.md) explains how the site is built and how to add an
experiment. Stage files by name, never with `git add -A`: a checkout can hold folders that must stay private.
