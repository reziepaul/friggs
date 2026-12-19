# CostLog short demonstration

Open the [live CostLog demo](https://costlog-demo.onrender.com). Sign in as `reviewer` using the password provided separately by the project owner. The first request may take a minute on the free hosting plan.

## Two-minute walkthrough

1. Open **Overview** to see recorded net impact, increases, savings and unknown counts.
2. Select **Simulate event**. Keep the `demo-api` service and `dev` environment, enter a title and summary, then select **Ingest simulated event**. A new external event ID is generated when the field is blank.
3. Select **Review cost impact**. Enter a monthly cost delta such as `-10`, choose **Estimated**, add evidence notes and save the review.
4. Select **Replay same event**. The application reports that the replay was ignored and retains the reviewed impact.
5. Open **Changes** to find the reviewed entry. Select its service link to view the service history.
6. Return to **Overview** to see the updated savings. Open **Digest** to view or download the seven-day Markdown report.

These steps create a sample record in the shared demo database. Negative values represent estimated savings in this example. They do not establish causation or reflect a live cloud bill.
