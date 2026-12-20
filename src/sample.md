# Welcome to Markdown Viewer

Type on the left, read on the right. The colours follow today's TkMWorks theme. Drop a `.md` file anywhere to open it.
Nothing you write or open leaves your browser.

## What renders

- GitHub-flavoured Markdown: *emphasis*, **strong**, ~~strikethrough~~, `inline code`
- [Links](https://tkmworks.co.in) open in a new tab
- Task lists:
  - [x] Render safely
  - [x] Highlight code
  - [ ] Take over the world

> A block quote, for the sentences that deserve a margin.

## Code

```bash
aws sso login --profile tkmworks-prod
terraform plan -out tfplan
```

```yaml
Resources:
  SiteBucket:
    Type: AWS::S3::Bucket
```

## A table

| Account  | Purpose                    |
|----------|----------------------------|
| CICD     | Pipelines and build agents |
| Prod     | Sites, behind CloudFront   |
| NonProd  | Experiments and learning   |

---

### Safe by default

Script tags and event handlers are stripped before anything is shown.

<script>alert("not today")</script>
